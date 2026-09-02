<?php

namespace Tests\Unit;

use App\Support\LocalViteSessions;
use PHPUnit\Framework\TestCase;

class LocalViteSessionsTest extends TestCase
{
    public function test_accepts_vite_dev_origins(): void
    {
        $this->assertTrue(LocalViteSessions::originIsLocalVite('http://localhost:3000'));
        $this->assertTrue(LocalViteSessions::originIsLocalVite('http://localhost:3000/admin'));
        $this->assertTrue(LocalViteSessions::originIsLocalVite('http://127.0.0.1:3000'));
    }

    public function test_rejects_other_origins(): void
    {
        $this->assertFalse(LocalViteSessions::originIsLocalVite('https://dev.otragh3.ir'));
        $this->assertFalse(LocalViteSessions::originIsLocalVite('https://otragh3.ir'));
        $this->assertFalse(LocalViteSessions::originIsLocalVite('http://localhost:5173'));
        $this->assertFalse(LocalViteSessions::originIsLocalVite('http://localhost'));
        $this->assertFalse(LocalViteSessions::originIsLocalVite('http://evil.example:3000'));
    }
}
