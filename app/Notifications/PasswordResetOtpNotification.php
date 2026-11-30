<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class PasswordResetOtpNotification extends Notification
{
    use Queueable;

    /**
     * Create a new notification instance.
     */
    public function __construct(
        public readonly string $code,
        public readonly int $expiresInMinutes = 10,
    ) {}

    /**
     * Get the notification's delivery channels.
     *
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    /**
     * Get the mail representation of the notification.
     */
    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Kode OTP Atur Ulang Kata Sandi — RuangKampus')
            ->greeting('Halo, '.($notifiable->name ?? 'Pengguna RuangKampus').'!')
            ->line('Kami menerima permintaan untuk mengatur ulang kata sandi akun RuangKampus Anda.')
            ->line('Gunakan kode OTP 6 digit berikut untuk melanjutkan:')
            ->line('**'.$this->code.'**')
            ->line("Kode ini berlaku selama {$this->expiresInMinutes} menit dan hanya dapat digunakan satu kali.")
            ->line('Jika Anda tidak meminta pengaturan ulang kata sandi, abaikan email ini.');
    }
}
