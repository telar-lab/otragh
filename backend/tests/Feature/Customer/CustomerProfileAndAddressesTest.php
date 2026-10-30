<?php

namespace Tests\Feature\Customer;

use App\Models\Customer;
use App\Models\CustomerAddress;
use App\Models\User;
use Tests\ApiTestCase;

class CustomerProfileAndAddressesTest extends ApiTestCase
{
    public function test_customer_can_view_and_update_profile(): void
    {
        $customer = Customer::factory()->claimed()->create([
            'name' => 'Old Name',
        ]);
        $user = User::query()->findOrFail($customer->user_id);

        $this->actingAs($user);

        $show = $this->getJson('/api/v1/customer/profile');
        $show->assertOk()
            ->assertJsonPath('data.id', $customer->id)
            ->assertJsonPath('data.name', 'Old Name');

        $update = $this->withHeaders($this->sessionHeaders())->patchJson('/api/v1/customer/profile', [
            'version' => $customer->version,
            'name' => 'New Name',
            'birth_date' => '1990-05-01',
        ]);

        $update->assertOk()
            ->assertJsonPath('data.name', 'New Name')
            ->assertJsonPath('data.birth_date', '1990-05-01')
            ->assertJsonPath('data.version', $customer->version + 1);

        $gender = $this->withHeaders($this->sessionHeaders())->patchJson('/api/v1/customer/profile', [
            'version' => $customer->version + 1,
            'gender' => 'female',
        ]);
        $gender->assertOk()->assertJsonPath('data.gender', 'female');

        $this->assertDatabaseHas('customers', [
            'id' => $customer->id,
            'name' => 'New Name',
        ]);
    }

    public function test_stale_profile_version_returns_conflict(): void
    {
        $customer = Customer::factory()->claimed()->create(['version' => 3]);
        $user = User::query()->findOrFail($customer->user_id);
        $this->actingAs($user);

        $response = $this->withHeaders($this->sessionHeaders())->patchJson('/api/v1/customer/profile', [
            'version' => 2,
            'name' => 'Nope',
        ]);

        $response->assertStatus(409);
    }

    public function test_customer_address_crud_and_default_reassignment(): void
    {
        $customer = Customer::factory()->claimed()->create();
        $user = User::query()->findOrFail($customer->user_id);
        $this->actingAs($user);

        $first = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/customer/addresses', [
            'label' => 'منزل',
            'recipient_name' => 'Ali',
            'recipient_phone' => '09121234567',
            'address_line' => 'Sari street 1',
        ]);
        $first->assertCreated()->assertJsonPath('data.is_default', true);
        $firstId = $first->json('data.id');

        $second = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/customer/addresses', [
            'label' => 'محل کار',
            'recipient_name' => 'Ali',
            'recipient_phone' => '09121234567',
            'address_line' => 'Sari street 2',
            'is_default' => true,
        ]);
        $second->assertCreated()->assertJsonPath('data.is_default', true);
        $secondId = $second->json('data.id');

        $this->assertDatabaseHas('customer_addresses', ['id' => $firstId, 'is_default' => false]);

        $list = $this->getJson('/api/v1/customer/addresses');
        $list->assertOk()->assertJsonPath('meta.total', 2);

        $patch = $this->withHeaders($this->sessionHeaders())->patchJson("/api/v1/customer/addresses/{$secondId}", [
            'version' => 1,
            'label' => 'دفتر',
        ]);
        $patch->assertOk()->assertJsonPath('data.label', 'دفتر')->assertJsonPath('data.version', 2);

        $delete = $this->withHeaders($this->sessionHeaders())->deleteJson("/api/v1/customer/addresses/{$secondId}");
        $delete->assertOk()->assertJsonPath('data.deleted', true);

        $this->assertDatabaseMissing('customer_addresses', ['id' => $secondId]);
        $this->assertDatabaseHas('customer_addresses', ['id' => $firstId, 'is_default' => true]);
    }

    public function test_customer_cannot_access_another_customers_address(): void
    {
        $owner = Customer::factory()->claimed()->create();
        $address = CustomerAddress::factory()->for($owner)->create();
        $intruder = Customer::factory()->claimed()->create();
        $this->actingAs(User::query()->findOrFail($intruder->user_id));

        $this->getJson("/api/v1/customer/addresses/{$address->id}")->assertForbidden();
    }

    public function test_admin_cannot_use_customer_profile_routes(): void
    {
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        $this->getJson('/api/v1/customer/profile')->assertForbidden();
    }

    public function test_registration_persists_optional_address(): void
    {
        $request = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/request', [
            'phone' => '09125556677',
            'purpose' => 'register',
        ]);
        $request->assertOk();
        $challengeId = $request->json('data.challenge_id');

        $verify = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/verify', [
            'challenge_id' => $challengeId,
            'code' => $this->otpCodeFor($challengeId),
            'name' => 'New Customer',
            'address' => 'Sari, Farhang street',
        ]);
        $verify->assertOk()
            ->assertJsonPath('data.customer.addresses.0.address_line', 'Sari, Farhang street');

        $customer = Customer::query()->where('normalized_phone', '09125556677')->firstOrFail();
        $this->assertDatabaseHas('customer_addresses', [
            'customer_id' => $customer->id,
            'address_line' => 'Sari, Farhang street',
            'is_default' => true,
        ]);

        $me = $this->withHeaders($this->sessionHeaders())->getJson('/api/v1/me');
        $me->assertOk()
            ->assertJsonPath('data.customer.addresses.0.address_line', 'Sari, Farhang street')
            ->assertJsonPath('data.user.customer.addresses.0.address_line', 'Sari, Farhang street');

        $profile = $this->withHeaders($this->sessionHeaders())->getJson('/api/v1/customer/profile');
        $profile->assertOk()
            ->assertJsonPath('data.addresses.0.address_line', 'Sari, Farhang street');

        $addresses = $this->withHeaders($this->sessionHeaders())->getJson('/api/v1/customer/addresses');
        $addresses->assertOk()
            ->assertJsonPath('data.0.address_line', 'Sari, Farhang street');
    }

    public function test_phone_change_requires_otp_verification_token(): void
    {
        $customer = Customer::factory()->claimed()->create([
            'normalized_phone' => '09121112233',
        ]);
        $user = User::query()->findOrFail($customer->user_id);
        $user->forceFill([
            'phone' => '09121112233',
            'phone_verified_at' => now('UTC'),
        ])->save();
        $this->actingAs($user);

        $otpRequest = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/request', [
            'phone' => '09129998877',
            'purpose' => 'change_phone',
        ]);
        $otpRequest->assertOk();
        $challengeId = $otpRequest->json('data.challenge_id');

        $verify = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/verify', [
            'challenge_id' => $challengeId,
            'code' => $this->otpCodeFor($challengeId),
        ]);
        $verify->assertOk();
        $token = $verify->json('data.verification_token');
        $this->assertNotNull($token);

        $customer->refresh();
        $this->assertSame('09121112233', $customer->normalized_phone);

        $update = $this->withHeaders($this->sessionHeaders())->patchJson('/api/v1/customer/profile', [
            'version' => $customer->version,
            'phone' => '09129998877',
            'verification_token' => $token,
        ]);
        $update->assertOk()->assertJsonPath('data.phone', '09129998877');
    }
}
