<!doctype html><html lang="id"><head><meta charset="utf-8"><style>
@page{margin:20mm}body{font-family:"DejaVu Sans",sans-serif;color:#17243b;font-size:11px;line-height:1.55}h1,h2,p{margin:0}header{text-align:center;border-bottom:2px solid #3459d6;padding-bottom:14px;margin-bottom:22px}header h1{font-size:20px;font-weight:400;color:#3459d6}header p{color:#53627a}.title{text-align:center;font-size:17px;margin:18px 0 6px}.number{text-align:center;margin-bottom:24px}.grid{width:100%;border-collapse:collapse;margin:12px 0}.grid td{padding:5px 8px;vertical-align:top;border-bottom:1px solid #e4e9f3}.grid td:first-child{width:35%;color:#53627a}.section{font-size:13px;margin-top:20px;margin-bottom:6px}.rules{padding-left:18px}.signatures{width:100%;margin-top:30px}.signatures td{width:50%;vertical-align:top}.signature{height:62px;max-width:150px}.footer{position:fixed;bottom:-10mm;left:0;right:0;text-align:center;color:#6f7c91;font-size:9px}
</style></head><body>
<header><h1>RuangKampus</h1><p>Pengelola Fasilitas RuangKampus • Dokumen simulasi</p></header>
<div class="title">Surat Persetujuan Peminjaman Ruangan</div><div class="number">Nomor: {{ $data['letter_number'] }}</div>
<p>Pengajuan berikut telah diperiksa dan disetujui melalui sistem RuangKampus.</p>
<div class="section">Data pemohon dan kegiatan</div>
<table class="grid">
<tr><td>Nama / NIM-NIP</td><td>{{ $data['applicant_name'] }} / {{ $data['identity_number'] }}</td></tr>
<tr><td>Penyelenggara</td><td>{{ $data['organizer_name'] }}</td></tr><tr><td>Kontak</td><td>{{ $data['phone'] }}</td></tr>
<tr><td>Kegiatan</td><td>{{ $data['event_name'] }}</td></tr><tr><td>Deskripsi</td><td>{{ $data['event_description'] }}</td></tr>
<tr><td>Lokasi</td><td>{{ $data['room'] }}, Gedung {{ $data['building'] }}</td></tr><tr><td>Jadwal</td><td>{{ $data['date'] }}, {{ $data['time'] }}</td></tr>
<tr><td>Peserta</td><td>{{ $data['participant_count'] }} orang</td></tr><tr><td>Nomor pengajuan</td><td>{{ $data['reference'] }}</td></tr>
</table>
<div class="section">Tata tertib</div><ol class="rules"><li>Menjaga kebersihan dan menggunakan fasilitas sesuai tujuan.</li><li>Mematuhi waktu termasuk persiapan dan pembersihan.</li><li>Melaporkan kerusakan dan bertanggung jawab atas data pengajuan.</li></ol>
<table class="signatures"><tr><td>Pemohon<br><img class="signature" src="data:image/png;base64,{{ $signature }}"><br>{{ $data['applicant_name'] }}</td><td>Disetujui melalui sistem RuangKampus<br><br><br><br>{{ $data['admin'] }}<br>{{ $data['issued_at'] }}</td></tr></table>
<div class="footer">Dokumen simulasi • {{ $data['reference'] }} • Halaman 1</div>
</body></html>
