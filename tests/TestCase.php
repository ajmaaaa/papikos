<?php

namespace Tests;

use Illuminate\Support\Facades\DB;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    protected $dropViews = true;

    public function createApplication(): \Illuminate\Foundation\Application
    {
        $app = parent::createApplication();
        $connection = DB::connection();
        if (!$app->environment('testing') || $connection->getDriverName() !== 'mysql' ||
            !preg_match('/^papikos_test(?:_[a-z0-9_]+)?$/D', $connection->getDatabaseName())) {
            throw new \RuntimeException('Integration tests require a disposable MySQL database named papikos_test or papikos_test_*.');
        }
        return $app;
    }
}
