<!doctype html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ $subject }}</title>
</head>
<body style="margin:0;background-color:#f3f6f4;color:#17332f;font-family:Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#f3f6f4" style="background-color:#f3f6f4;">
    <tr>
        <td align="center" style="padding:32px 16px;">
            <!--[if mso]><table role="presentation" width="544" align="center"><tr><td><![endif]-->
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#ffffff" style="max-width:544px;background-color:#ffffff;border:1px solid #dce9e4;border-radius:18px;">
                <tr>
                    <td bgcolor="#0b5f58" style="padding:22px 26px;background-color:#0b5f58;border-radius:17px 17px 0 0;color:#ffffff;">
                        <div style="font-size:21px;line-height:27px;font-weight:700;letter-spacing:1px;">PAPIKOS</div>
                        <div style="margin-top:3px;font-size:13px;line-height:19px;color:#d9f2ed;">Cari dan kelola kos di Tanjungpinang</div>
                    </td>
                </tr>
                <tr>
                    <td style="padding:27px 26px 28px;">
                        <h1 style="margin:0 0 12px;font-size:25px;line-height:32px;color:#17332f;">{{ $subject }}</h1>
                        <p style="margin:0;font-size:16px;line-height:25px;color:#344e48;">{!! nl2br(e($body)) !!}</p>
                        @if (isset($code))
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:20px 0 0;">
                                <tr>
                                    <td align="center" bgcolor="#e7f4f0" style="padding:17px 8px;background-color:#e7f4f0;border:1px solid #cbe7df;border-radius:10px;">
                                        <div style="font-size:12px;line-height:18px;font-weight:700;color:#0b5f58;">KODE VERIFIKASI</div>
                                        <div style="margin-top:6px;font-size:30px;line-height:38px;font-weight:700;letter-spacing:4px;color:#17332f;">{{ $code }}</div>
                                    </td>
                                </tr>
                            </table>
                        @elseif (isset($resetUrl))
                            <table role="presentation" cellspacing="0" cellpadding="0" style="margin:20px 0 0;">
                                <tr>
                                    <td bgcolor="#0f766e" style="background-color:#0f766e;border-radius:8px;mso-padding-alt:12px 20px;">
                                        <a href="{{ $resetUrl }}" style="display:inline-block;padding:12px 20px;color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;line-height:20px;">Atur ulang kata sandi</a>
                                    </td>
                                </tr>
                            </table>
                        @endif
                        @isset($notice)
                            <p style="margin:19px 0 0;font-size:14px;line-height:22px;color:#344e48;">{{ $notice }}</p>
                        @endisset
                    </td>
                </tr>
                <tr>
                    <td style="padding:15px 26px;border-top:1px solid #dce9e4;font-size:12px;line-height:18px;color:#536863;">Pesan otomatis dari PAPIKOS.</td>
                </tr>
            </table>
            <!--[if mso]></td></tr></table><![endif]-->
        </td>
    </tr>
</table>
</body>
</html>
