<?php

namespace App\Providers;

use Illuminate\Database\Connectors\PostgresConnector;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Facades\Vite;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->bind('db.connector.pgsql', fn () => new class extends PostgresConnector
        {
            protected function getDsn(array $config): string
            {
                $dsn = parent::getDsn($config);
                $host = (string) ($config['host'] ?? '');

                if (str_ends_with($host, '.neon.tech') && ! str_contains($dsn, 'endpoint=')) {
                    $endpoint = explode('.', $host)[0];
                    $dsn .= ";options='endpoint={$endpoint}'";
                }

                return $dsn;
            }
        });
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        if ($this->app->environment('production')) {
            URL::forceScheme('https');
        }

        Vite::prefetch(concurrency: 3);

        Password::defaults(function () {
            return Password::min(8)
                ->letters()
                ->numbers()
                ->symbols();
        });
    }
}
