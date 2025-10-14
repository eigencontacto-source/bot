// Test Auth Flow - Debug Registration and Login
require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error('❌ Missing environment variables!');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function testAuthFlow() {
  console.log('\n🧪 Testing Authentication Flow...\n');

  // Test 1: Check existing clients
  console.log('1️⃣ Checking existing clients...');
  const { data: allClients, error: listError } = await supabase
    .from('clients')
    .select('*')
    .limit(10);

  if (listError) {
    console.error('❌ Error fetching clients:', listError.message);
    return;
  }

  console.log(`✅ Found ${allClients.length} client(s) in database:`);
  allClients.forEach(client => {
    console.log(`   - ${client.name} (${client.client_identifier}) - Status: ${client.status}`);
  });

  // Test 2: Try to register a new test client
  console.log('\n2️⃣ Testing registration...');
  const testIdentifier = `test_${Date.now()}`;
  const newClient = {
    name: 'Test Registration User',
    email: `test_${Date.now()}@example.com`,
    phone: '+1234567890',
    client_identifier: testIdentifier,
    enrollment_date: new Date().toISOString().split('T')[0],
    status: 'active',
    notes: 'Test client for debugging'
  };

  console.log(`   Registering: ${testIdentifier}`);

  const { data: registered, error: regError } = await supabase
    .from('clients')
    .insert([newClient])
    .select()
    .single();

  if (regError) {
    console.error('❌ Registration failed:', regError.message);
    return;
  }

  console.log('✅ Registration successful!');
  console.log(`   ID: ${registered.id}`);
  console.log(`   Name: ${registered.name}`);
  console.log(`   Identifier: ${registered.client_identifier}`);
  console.log(`   Status: ${registered.status}`);

  // Test 3: Try to identify (login) with the registered client
  console.log('\n3️⃣ Testing identification (login)...');
  
  // Method 1: By client_identifier
  console.log(`   Testing with client_identifier: ${testIdentifier}`);
  const { data: foundById, error: idError } = await supabase
    .from('clients')
    .select('id, name, email, phone, client_identifier, status')
    .eq('client_identifier', testIdentifier)
    .single();

  if (idError) {
    console.error('❌ Identification failed (by identifier):', idError.message);
  } else {
    console.log('✅ Found by identifier!');
    console.log(`   Name: ${foundById.name}`);
    console.log(`   Status: ${foundById.status}`);
  }

  // Method 2: Using OR condition (like the actual endpoint)
  console.log(`\n   Testing with OR condition...`);
  const { data: foundByOr, error: orError } = await supabase
    .from('clients')
    .select('id, name, email, phone, client_identifier, status')
    .or(`email.eq.${newClient.email},client_identifier.eq.${testIdentifier}`)
    .single();

  if (orError) {
    console.error('❌ Identification failed (OR condition):', orError.message);
  } else {
    console.log('✅ Found with OR condition!');
    console.log(`   Name: ${foundByOr.name}`);
    console.log(`   Status: ${foundByOr.status}`);
  }

  // Test 4: Test with existing test_user
  console.log('\n4️⃣ Testing with existing test_user...');
  const { data: testUser, error: testError } = await supabase
    .from('clients')
    .select('*')
    .or(`email.eq.test_user,client_identifier.eq.test_user`)
    .single();

  if (testError) {
    console.error('❌ test_user not found:', testError.message);
    console.log('   💡 Running create-test-client.js to create test accounts...');
  } else {
    console.log('✅ test_user found!');
    console.log(`   ID: ${testUser.id}`);
    console.log(`   Name: ${testUser.name}`);
    console.log(`   Email: ${testUser.email}`);
    console.log(`   Identifier: ${testUser.client_identifier}`);
    console.log(`   Status: ${testUser.status}`);
  }

  console.log('\n🎯 Summary:');
  console.log('─────────────────────────────────────');
  console.log(`Total clients in database: ${allClients.length}`);
  console.log(`Test registration: ${regError ? '❌ Failed' : '✅ Success'}`);
  console.log(`Test identification: ${orError ? '❌ Failed' : '✅ Success'}`);
  console.log(`test_user exists: ${testError ? '❌ No' : '✅ Yes'}`);
  console.log('─────────────────────────────────────\n');

  console.log('💡 Available identifiers for login:');
  allClients.forEach(client => {
    console.log(`   → ${client.client_identifier}`);
  });
  console.log(`   → ${testIdentifier} (just created)\n`);

  // Clean up the test client
  console.log('🧹 Cleaning up test client...');
  await supabase
    .from('clients')
    .delete()
    .eq('id', registered.id);
  console.log('✅ Cleanup complete\n');
}

testAuthFlow()
  .then(() => {
    console.log('✨ Test complete!\n');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
