<?php

namespace App\Http\Controllers;

use App\Services\{BookingService, BusinessEvents, ListingModeration};
use Illuminate\Http\Request;
use Illuminate\Support\Facades\{DB, Storage};
use Illuminate\Validation\Rule;

final class ListingAppealController extends Controller
{
    public function __construct(private BookingService $bookings, private BusinessEvents $events, private ListingModeration $moderation) {}

    public function store(Request $request, int $id)
    {
        $owner = $request->user();
        $this->bookings->role($owner, 'pemilik');
        $data = $request->validate([
            'version' => 'required|integer|min:1',
            'reason' => 'required|string|min:20|max:1000',
            'evidence' => 'nullable|file|mimes:pdf,jpg,jpeg,png|max:2048',
        ]);
        $path = null;
        try {
            if ($request->hasFile('evidence')) {
                $path = $request->file('evidence')->store('banding-kos', 'local');
                abort_unless($path, 500, 'Bukti banding belum dapat disimpan.');
            }
            $appealId = DB::transaction(function () use ($id, $owner, $data, $path) {
                $kos = DB::table('kos')->where('id', $id)->lockForUpdate()->firstOrFail();
                abort_unless((int) $kos->pemilik_id === $owner->id, 403);
                if (!$kos->takedown_at || $kos->archived_at || (int) $kos->versi !== (int) $data['version']) {
                    BookingService::reject('Iklan tidak sedang diturunkan atau statusnya sudah berubah.');
                }
                if ($this->moderation->hasPendingAppeal($kos)) BookingService::reject('Banding untuk iklan ini masih menunggu keputusan.');
                $appealId = DB::table('banding_kos')->insertGetId([
                    'kos_id' => $id,
                    'pemohon_id' => $owner->id,
                    'versi_penurunan' => $kos->versi,
                    'alasan_penurunan' => $kos->takedown_reason,
                    'alasan_banding' => $data['reason'],
                    'bukti_privat' => $path,
                    'diajukan_at' => now(),
                ]);
                $this->events->record($owner->id, 'ajukan_banding_kos', 'banding_kos:'.$appealId);
                $this->events->notify($this->events->admins(), 'listing-appeal:'.$appealId.':submitted', 'Banding kos baru',
                    'Banding iklan '.$kos->nama.' menunggu tinjauan.', 'admin-listing-appeals', inAppNow: true);
                return $appealId;
            }, 3);
        } catch (\Throwable $e) {
            if ($path) Storage::disk('local')->delete($path);
            throw $e;
        }
        return response()->json(['id' => (string) $appealId, 'message' => 'Banding dikirim. Iklan tetap tersembunyi sampai admin memutuskan.'], 201);
    }

    public function decide(Request $request, int $id)
    {
        $admin = $request->user();
        $this->bookings->role($admin, 'admin');
        $data = $request->validate([
            'status' => ['required', Rule::in(['approved', 'rejected'])],
            'note' => 'required|string|min:5|max:1000',
        ]);
        $approved = $data['status'] === 'approved';
        $kosId = DB::table('banding_kos')->where('id', $id)->value('kos_id');
        abort_unless($kosId, 404);
        DB::transaction(function () use ($id, $kosId, $admin, $data, $approved) {
            $kos = DB::table('kos')->where('id', $kosId)->lockForUpdate()->firstOrFail();
            $appeal = DB::table('banding_kos')->where('id', $id)->lockForUpdate()->firstOrFail();
            if ($appeal->status !== 'pending' || !$kos->takedown_at || $kos->archived_at || (int) $appeal->versi_penurunan !== (int) $kos->versi) {
                BookingService::reject('Banding sudah diputuskan atau pembatasan iklan sudah berubah.');
            }
            if ($approved) $this->moderation->applyLocked($kos, $admin->id, false, $data['note']);
            DB::table('banding_kos')->where('id', $id)->update([
                'status' => $data['status'], 'peninjau_id' => $admin->id,
                'catatan_admin' => $data['note'], 'diputuskan_at' => now(),
            ]);
            $this->events->record($admin->id, $approved ? 'setujui_banding_kos' : 'tolak_banding_kos', 'banding_kos:'.$id, $data['note']);
            $this->events->notify([$appeal->pemohon_id], 'listing-appeal:'.$id.':decided', $approved ? 'Banding kos disetujui' : 'Banding kos ditolak',
                $kos->nama.': '.$data['note'].($approved ? ' Iklan tetap tersembunyi sampai Anda menayangkannya lagi.' : ' Iklan masih diturunkan.'),
                'owner-my-kos', inAppNow: true);
        }, 3);
        return response()->json(['message' => $approved ? 'Banding disetujui. Pemilik dapat menayangkan iklan lagi.' : 'Banding ditolak. Iklan tetap diturunkan.']);
    }

    public function evidence(Request $request, int $id)
    {
        $user = $request->user();
        abort_unless(in_array($user->peran, ['admin', 'pemilik'], true), 404);
        $path = DB::table('banding_kos')->where('id', $id)
            ->when($user->peran === 'pemilik', fn ($query) => $query->where('pemohon_id', $user->id))->value('bukti_privat');
        $disk = Storage::disk('local');
        abort_unless($path && $disk->exists($path), 404);
        return $disk->download($path, 'bukti-banding-'.$id.'.'.pathinfo($path, PATHINFO_EXTENSION));
    }
}
