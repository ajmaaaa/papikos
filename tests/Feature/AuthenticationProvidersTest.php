<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\{DB, Hash, Http, Mail};
use Tests\TestCase;

class AuthenticationProvidersTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withCredentials();
        Http::preventStrayRequests();
        config(['papikos.email_login_otp' => false, 'papikos.email_api_key' => null]);
    }

    private function account(): int
    {
        return DB::table('pengguna')->insertGetId(['nama' => 'Pemilik Uji', 'email' => 'owner@example.test',
            'password_hash' => Hash::make('password123'), 'peran' => 'pemilik', 'status' => 'aktif', 'created_at' => now()]);
    }

    private function passwordLogin()
    {
        return $this->postJson('/api/auth/login', ['identifier' => 'owner@example.test', 'password' => 'password123']);
    }

    private function enableEmailOtp(int $status = 200): void
    {
        config(['papikos.email_login_otp' => true, 'papikos.email_api_key' => 'test-email-key']);
        Http::fake(['api.resend.com/emails' => Http::response(['id' => 'test-email'], $status)]);
    }

    private function deliveredCode(): string
    {
        $request = Http::recorded()->last()[0];
        $this->assertSame(['owner@example.test'], $request['to']);
        preg_match('/Kode Anda: (\d{6})\./', $request['text'], $matches);
        $this->assertStringContainsString($matches[1], $request['html']);
        $this->assertStringContainsString('Berlaku 5 menit.', $request['html']);
        return $matches[1];
    }

    public function test_password_login_requires_email_code_before_creating_session_and_rejects_replay(): void
    {
        $user = $this->account(); $this->enableEmailOtp();
        $this->passwordLogin()->assertOk()->assertJsonPath('otpRequired', true)->assertJsonPath('deliveryMode', 'api');
        $this->assertDatabaseCount('sesi', 0);
        $this->getJson('/api/bootstrap')->assertJsonPath('currentUser', null);
        $this->postJson('/api/auth/otp', ['code' => '000000'])->assertUnprocessable();
        $code = $this->deliveredCode();
        $this->postJson('/api/auth/otp', ['code' => $code])->assertOk()->assertJsonPath('role', 'pemilik');
        $this->withCookie(config('session.cookie'), session()->getId());
        $this->getJson('/api/bootstrap')->assertJsonPath('currentUser.id', (string) $user);
        $this->postJson('/api/auth/otp', ['code' => $code])->assertUnprocessable();
        $this->assertDatabaseCount('sesi', 1);
    }

    public function test_expired_code_can_be_replaced_but_cannot_log_in(): void
    {
        $this->account(); $this->enableEmailOtp();
        $this->passwordLogin()->assertOk(); $first = DB::table('token_akun')->value('id');
        $this->postJson('/api/auth/otp/resend')->assertTooManyRequests();
        $this->travel(6)->minutes();
        $this->postJson('/api/auth/otp', ['code' => $this->deliveredCode()])->assertUnprocessable();
        $this->postJson('/api/auth/otp/resend')->assertOk();
        $this->assertNotNull(DB::table('token_akun')->where('id', $first)->value('used_at'));
        $this->postJson('/api/auth/otp', ['code' => $this->deliveredCode()])->assertOk();
    }

    public function test_otp_delivery_failure_does_not_sign_in(): void
    {
        $this->account(); $this->enableEmailOtp(503);
        $this->passwordLogin()->assertServiceUnavailable();
        $this->postJson('/api/auth/otp', ['code' => $this->deliveredCode()])->assertUnprocessable();
        $this->assertDatabaseCount('sesi', 0);
    }

    public function test_otp_via_laravel_mail_has_html_and_plain_text_with_the_same_code(): void
    {
        $this->account();
        config(['papikos.email_login_otp' => true, 'mail.default' => 'array']);
        $this->passwordLogin()->assertOk()->assertJsonPath('otpRequired', true);

        $message = Mail::mailer('array')->getSymfonyTransport()->messages()->last()->getOriginalMessage();
        $this->assertSame('owner@example.test', $message->getTo()[0]->getAddress());
        $this->assertMatchesRegularExpression('/Kode Anda: \d{6}\./', $message->getTextBody());
        preg_match('/Kode Anda: (\d{6})\./', $message->getTextBody(), $matches);
        $this->assertStringContainsString($matches[1], $message->getHtmlBody());
        $this->assertStringContainsString('multipart/alternative', $message->toString());
        $this->postJson('/api/auth/otp', ['code' => $matches[1]])->assertOk();
    }

    private function enableGoogle(bool $verified = true, string $sub = 'google-user-1', string $email = 'owner@example.test', string $name = 'Pemilik Uji'): void
    {
        config(['papikos.google.client_id' => 'test-client', 'papikos.google.client_secret' => 'test-secret',
            'papikos.google.redirect_uri' => 'http://localhost/auth/google/callback']);
        Http::fake(['oauth2.googleapis.com/token' => Http::response(['access_token' => 'test-token']),
            'openidconnect.googleapis.com/v1/userinfo' => Http::response([
                'sub' => $sub, 'email' => $email, 'email_verified' => $verified, 'name' => $name,
            ])]);
    }

    private function googleStart(string $route = '/api/auth/google'): array
    {
        $url = $this->postJson($route)->assertOk()->json('url');
        parse_str(parse_url($url, PHP_URL_QUERY), $query);
        return $query;
    }

    private function googleCallback(string $state)
    {
        return $this->get('/auth/google/callback?'.http_build_query(['state' => $state, 'code' => 'authorization-code']));
    }

    /** Complete the first-time Google onboarding flow for the given profile and return the new user id. */
    private function googleSignup(string $role = 'tenant', string $sub = 'google-user-1', string $email = 'owner@example.test', string $name = 'Pemilik Uji'): int
    {
        $this->enableGoogle(true, $sub, $email, $name);
        $query = $this->googleStart();
        $this->googleCallback($query['state'])->assertRedirect('/?google=signup');
        $this->withCookie(config('session.cookie'), session()->getId());
        $this->postJson('/api/auth/google/complete', ['role' => $role])
            ->assertOk()
            ->assertJsonPath('role', $role === 'tenant' ? 'penyewa' : 'pemilik')
            ->assertJsonStructure(['message', 'role', 'csrfToken']);
        $this->withCookie(config('session.cookie'), session()->getId());
        return (int) DB::table('pengguna')->orderByDesc('id')->value('id');
    }

    public function test_bootstrap_refreshes_do_not_spend_google_sign_in_attempts(): void
    {
        $this->enableGoogle();
        for ($n = 0; $n < 12; $n++) $this->getJson('/api/bootstrap')->assertOk();
        for ($n = 0; $n < 10; $n++) $this->postJson('/api/auth/google')->assertOk();
        $this->postJson('/api/auth/google')->assertTooManyRequests();
        $this->getJson('/api/bootstrap')->assertOk();
    }

    public function test_google_first_time_signup_defers_account_creation_until_role_is_chosen(): void
    {
        $this->enableGoogle();
        $query = $this->googleStart();
        $this->googleCallback($query['state'])->assertRedirect('/?google=signup');
        $this->withCookie(config('session.cookie'), session()->getId());

        $this->assertDatabaseCount('pengguna', 0);
        $this->assertDatabaseCount('sesi', 0);
        $this->getJson('/api/bootstrap')->assertOk()
            ->assertJsonPath('googleSignup', true)
            ->assertJsonPath('currentUser', null);
        // A page refresh must be able to reopen the pending signup state.
        $this->getJson('/api/bootstrap')->assertJsonPath('googleSignup', true);

        $this->postJson('/api/auth/google/complete', ['role' => 'tenant'])
            ->assertOk()
            ->assertJsonPath('role', 'penyewa')
            ->assertJsonStructure(['message', 'role', 'csrfToken']);

        $user = DB::table('pengguna')->first();
        $this->assertSame('owner@example.test', $user->email);
        $this->assertSame('google-user-1', $user->google_subject);
        $this->assertSame('penyewa', $user->peran);
        $this->assertSame('aktif', $user->status);
        $this->assertNull($user->password_hash);

        $this->withCookie(config('session.cookie'), session()->getId());
        $this->getJson('/api/bootstrap')->assertOk()
            ->assertJsonPath('googleSignup', false)
            ->assertJsonPath('currentUser.id', (string) $user->id)
            ->assertJsonPath('currentUser.role', 'tenant')
            ->assertJsonPath('currentUser.googleLinked', true)
            ->assertJsonPath('currentUser.hasPassword', false);
    }

    public function test_google_signup_can_choose_owner_role(): void
    {
        $id = $this->googleSignup('owner', 'google-owner', 'owner-google@example.test', 'Pemilik Google');

        $this->assertDatabaseHas('pengguna', ['id' => $id, 'peran' => 'pemilik', 'email' => 'owner-google@example.test',
            'google_subject' => 'google-owner', 'password_hash' => null]);
        $this->getJson('/api/bootstrap')->assertOk()
            ->assertJsonPath('currentUser.role', 'owner')
            ->assertJsonPath('currentUser.hasPassword', false);
    }

    public function test_google_signup_rejects_admin_and_unknown_roles_without_consuming_pending_state(): void
    {
        $this->enableGoogle();
        $query = $this->googleStart();
        $this->googleCallback($query['state'])->assertRedirect('/?google=signup');
        $this->withCookie(config('session.cookie'), session()->getId());

        $this->postJson('/api/auth/google/complete', ['role' => 'admin'])->assertUnprocessable();
        $this->postJson('/api/auth/google/complete', ['role' => 'landlord'])->assertUnprocessable();
        $this->postJson('/api/auth/google/complete', [])->assertUnprocessable();
        $this->assertDatabaseCount('pengguna', 0);
        $this->getJson('/api/bootstrap')->assertJsonPath('googleSignup', true);

        $this->postJson('/api/auth/google/complete', ['role' => 'tenant'])->assertOk();
        $this->assertDatabaseCount('pengguna', 1);
        $this->assertDatabaseHas('pengguna', ['peran' => 'penyewa', 'status' => 'aktif']);
    }

    public function test_google_completion_without_a_pending_signup_is_rejected(): void
    {
        $this->enableGoogle();
        $this->postJson('/api/auth/google/complete', ['role' => 'tenant'])->assertUnprocessable();
        $this->assertDatabaseCount('pengguna', 0);
        $this->assertDatabaseCount('sesi', 0);
    }

    public function test_expired_google_signup_cannot_create_an_account(): void
    {
        $this->enableGoogle();
        $query = $this->googleStart();
        $this->googleCallback($query['state'])->assertRedirect('/?google=signup');
        $this->withCookie(config('session.cookie'), session()->getId());

        $this->travel(11)->minutes();
        $this->getJson('/api/bootstrap')->assertOk()
            ->assertJsonPath('googleSignup', false)
            ->assertJsonPath('currentUser', null);
        $this->postJson('/api/auth/google/complete', ['role' => 'tenant'])->assertUnprocessable();
        $this->assertDatabaseCount('pengguna', 0);
        $this->assertDatabaseCount('sesi', 0);
    }

    public function test_completed_google_signup_cannot_be_replayed(): void
    {
        $id = $this->googleSignup();
        $this->getJson('/api/bootstrap')->assertJsonPath('currentUser.id', (string) $id);
        $this->postJson('/api/auth/google/complete', ['role' => 'owner'])->assertRedirect('/');

        $this->assertDatabaseCount('pengguna', 1);
        $this->assertDatabaseHas('pengguna', ['id' => $id, 'peran' => 'penyewa']);
        $this->getJson('/api/bootstrap')->assertOk()
            ->assertJsonPath('currentUser.id', (string) $id)
            ->assertJsonPath('currentUser.role', 'tenant')
            ->assertJsonPath('googleSignup', false);
    }

    public function test_returning_google_account_signs_in_without_duplicating_the_account(): void
    {
        $id = $this->googleSignup('tenant', 'google-return', 'returning@example.test');
        $this->postJson('/api/auth/logout')->assertOk();
        $this->assertSame(0, DB::table('sesi')->whereNull('revoked_at')->count());

        $this->enableGoogle(true, 'google-return', 'returning@example.test');
        $query = $this->googleStart();
        $this->googleCallback($query['state'])->assertRedirect('/penyewa?google=login');

        $this->assertDatabaseCount('pengguna', 1);
        $this->withCookie(config('session.cookie'), session()->getId());
        $this->getJson('/api/bootstrap')->assertOk()
            ->assertJsonPath('googleSignup', false)
            ->assertJsonPath('currentUser.id', (string) $id)
            ->assertJsonPath('currentUser.role', 'tenant')
            ->assertJsonPath('currentUser.hasPassword', false);
    }

    public function test_disabled_google_account_is_blocked(): void
    {
        $id = $this->account();
        DB::table('pengguna')->where('id', $id)->update(['google_subject' => 'google-user-1', 'status' => 'nonaktif']);
        $this->enableGoogle();

        $query = $this->googleStart();
        $this->googleCallback($query['state'])->assertRedirect('/?google=failed');

        $this->assertDatabaseCount('pengguna', 1);
        $this->assertDatabaseCount('sesi', 0);
        $this->getJson('/api/bootstrap')->assertJsonPath('currentUser', null)->assertJsonPath('googleSignup', false);
    }

    public function test_google_cannot_link_an_account_owned_by_a_different_subject(): void
    {
        $id = $this->account();
        DB::table('pengguna')->where('id', $id)->update(['google_subject' => 'google-user-2']);
        $this->enableGoogle(true, 'google-user-1', 'owner@example.test');

        $query = $this->googleStart();
        $this->googleCallback($query['state'])->assertRedirect('/?google=link_required');
        $this->assertDatabaseCount('sesi', 0);
        $this->assertDatabaseHas('pengguna', ['id' => $id, 'google_subject' => 'google-user-2']);

        $this->passwordLogin()->assertOk();
        $this->withCookie(config('session.cookie'), session()->getId());
        $link = $this->googleStart('/api/profile/google');
        $this->googleCallback($link['state'])->assertRedirect('/?google=link_failed');

        $this->assertDatabaseHas('pengguna', ['id' => $id, 'google_subject' => 'google-user-2']);
        $this->getJson('/api/bootstrap')->assertOk()
            ->assertJsonPath('currentUser.id', (string) $id)
            ->assertJsonPath('currentUser.googleLinked', true);
    }

    public function test_google_only_account_cannot_change_google_email_or_password_but_can_update_name_and_phone(): void
    {
        $id = $this->googleSignup();

        $this->patchJson('/api/profile', ['name' => 'Nama Baru', 'email' => 'changed@example.test', 'phone' => null])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('email');
        $this->assertDatabaseHas('pengguna', ['id' => $id, 'email' => 'owner@example.test', 'password_hash' => null]);

        $this->postJson('/api/profile/password', ['currentPassword' => 'password123', 'newPassword' => 'newpassword123'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('currentPassword');
        $this->assertNull(DB::table('pengguna')->where('id', $id)->value('password_hash'));

        config(['papikos.otp.driver' => 'log']);
        $this->patchJson('/api/profile', ['name' => 'Nama Baru', 'phone' => '081234567890'])
            ->assertOk()
            ->assertJsonCount(1, 'challenges');
        $this->assertDatabaseHas('pengguna', ['id' => $id, 'nama' => 'Nama Baru', 'email' => 'owner@example.test']);
    }

    public function test_google_only_account_cannot_use_manual_login_or_forgot_password(): void
    {
        $this->googleSignup('tenant', 'google-only', 'only@example.test');
        $this->postJson('/api/auth/logout')->assertOk();

        $this->postJson('/api/auth/login', ['identifier' => 'only@example.test', 'password' => 'password123'])
            ->assertUnprocessable();
        $this->assertSame(0, DB::table('sesi')->whereNull('revoked_at')->count());

        $this->postJson('/api/auth/forgot-password', ['email' => 'only@example.test'])
            ->assertOk()
            ->assertJsonPath('message', 'Jika email terdaftar, instruksi pemulihan akan dikirimkan.');
        $this->assertSame(0, DB::table('token_akun')->where('jenis', 'reset_sandi')->count());
        $this->assertSame(0, DB::table('outbox')->count());
        $this->getJson('/api/bootstrap')->assertJsonPath('currentUser', null);
    }

    public function test_google_requires_explicit_link_and_then_signs_in_to_existing_role(): void
    {
        $id = $this->account(); $this->enableGoogle();
        $query = $this->googleStart();
        $this->googleCallback($query['state'])->assertRedirect('/?google=link_required');
        $this->assertDatabaseHas('pengguna', ['id' => $id, 'google_subject' => null]);
        $this->assertDatabaseCount('sesi', 0);
        $this->getJson('/api/bootstrap')->assertJsonPath('currentUser', null)->assertJsonPath('googleSignup', false);

        $this->passwordLogin()->assertOk(); $this->withCookie(config('session.cookie'), session()->getId());
        $this->getJson('/api/bootstrap')->assertJsonPath('currentUser.hasPassword', true);
        $link = $this->googleStart('/api/profile/google');
        $this->googleCallback($link['state'])->assertRedirect('/pemilik?google=linked');
        $this->getJson('/api/bootstrap')->assertJsonPath('currentUser.googleLinked', true)
            ->assertJsonPath('currentUser.hasPassword', true)->assertJsonMissingPath('currentUser.google_subject');
        $this->assertDatabaseCount('pengguna', 1);
        $this->postJson('/api/auth/logout')->assertOk();
        $this->withCookie(config('session.cookie'), session()->getId());
        $login = $this->googleStart();
        $this->googleCallback($login['state'])->assertRedirect('/pemilik?google=login');
        $this->withCookie(config('session.cookie'), session()->getId());
        $this->getJson('/api/bootstrap')->assertJsonPath('currentUser.id', (string) $id)->assertJsonPath('currentUser.role', 'owner');
        Http::assertSent(fn ($request) => $request->url() === 'https://oauth2.googleapis.com/token' &&
            rtrim(strtr(base64_encode(hash('sha256', $request['code_verifier'], true)), '+/', '-_'), '=') === $login['code_challenge']);
    }

    public function test_google_rejects_invalid_state_without_exchange_and_unverified_email_even_if_linked(): void
    {
        $id = $this->account(); $this->enableGoogle(false);
        DB::table('pengguna')->where('id', $id)->update(['google_subject' => 'google-user-1']);
        $query = $this->googleStart();
        $this->googleCallback($query['state'].'extra')->assertRedirect('/?google=failed');
        $this->googleCallback($query['state'])->assertRedirect('/?google=failed');
        Http::assertNothingSent();
        $fresh = $this->googleStart();
        $this->googleCallback($fresh['state'])->assertRedirect('/?google=failed');
        $this->assertDatabaseCount('sesi', 0);
    }
}
