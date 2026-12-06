<?php

namespace App\Models;

use Illuminate\Foundation\Auth\User as Authenticatable;

class Pengguna extends Authenticatable
{
    protected $table = 'pengguna';
    public $timestamps = false;
    protected $guarded = ['id', 'peran', 'status'];
    protected $hidden = ['password_hash', 'nik_ciphertext', 'nik_lookup_hash', 'google_subject', 'avatar_path'];
    public function getAuthPasswordName(): string { return 'password_hash'; }
    public function getRememberTokenName(): string { return ''; }
}
