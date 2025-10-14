// Create Test Client for Login
// This script creates a demo client account for testing the chatbot

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error('❌ Missing environment variables!');
  console.error('Please ensure SUPABASE_URL and SUPABASE_SERVICE_KEY are set in .env file');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function createTestClient() {
  console.log('\n🚀 Creating test client account...\n');

  // Test client data
  const testClient = {
    name: 'Test User',
    email: 'test@example.com',
    phone: '+1 234 567 8900',
    client_identifier: 'test_user',
    enrollment_date: new Date().toISOString().split('T')[0],
    status: 'active',
    notes: 'Demo account for testing the chatbot system'
  };

  try {
    // Check if test client already exists
    const { data: existing, error: checkError } = await supabase
      .from('clients')
      .select('*')
      .eq('client_identifier', testClient.client_identifier)
      .single();

    if (existing) {
      console.log('ℹ️  Test client already exists!');
      console.log('\n📋 Login Credentials:');
      console.log('─────────────────────────────────────');
      console.log(`   Identifier: ${existing.client_identifier}`);
      console.log(`   Name: ${existing.name}`);
      console.log(`   Email: ${existing.email}`);
      console.log(`   Status: ${existing.status}`);
      console.log('─────────────────────────────────────\n');
      console.log('💡 Use the identifier "test_user" to login');
      return;
    }

    // Create new test client
    const { data: newClient, error } = await supabase
      .from('clients')
      .insert([testClient])
      .select()
      .single();

    if (error) {
      console.error('❌ Error creating test client:', error.message);
      process.exit(1);
    }

    console.log('✅ Test client created successfully!\n');
    console.log('📋 Login Credentials:');
    console.log('─────────────────────────────────────');
    console.log(`   Identifier: ${newClient.client_identifier}`);
    console.log(`   Name: ${newClient.name}`);
    console.log(`   Email: ${newClient.email}`);
    console.log(`   Status: ${newClient.status}`);
    console.log('─────────────────────────────────────\n');
    console.log('💡 Use the identifier "test_user" to login to the chatbot\n');

    // Also create demo clients from the guide
    console.log('📦 Creating additional demo clients from guide...\n');

    const demoClients = [
      {
        name: 'Juan Pérez',
        email: 'juan.perez@example.com',
        phone: '+34 600 123 456',
        client_identifier: 'juan_perez',
        enrollment_date: '2025-01-15',
        status: 'active',
        notes: 'Cliente muy activo, interesado en Meta Ads'
      },
      {
        name: 'María García',
        email: 'maria.garcia@example.com',
        phone: '+34 611 234 567',
        client_identifier: 'maria_garcia',
        enrollment_date: '2025-02-01',
        status: 'active',
        notes: 'Enfocada en Shopify y email marketing'
      }
    ];

    for (const client of demoClients) {
      // Check if exists
      const { data: existingDemo } = await supabase
        .from('clients')
        .select('client_identifier')
        .eq('client_identifier', client.client_identifier)
        .single();

      if (!existingDemo) {
        const { data, error } = await supabase
          .from('clients')
          .insert([client])
          .select()
          .single();

        if (error) {
          console.log(`   ⚠️  Could not create ${client.name}: ${error.message}`);
        } else {
          console.log(`   ✅ Created: ${data.name} (${data.client_identifier})`);
        }
      } else {
        console.log(`   ℹ️  Already exists: ${client.name}`);
      }
    }

    console.log('\n🎉 Setup complete!\n');
    console.log('Available login identifiers:');
    console.log('  • test_user');
    console.log('  • juan_perez');
    console.log('  • maria_garcia\n');

  } catch (error) {
    console.error('❌ Unexpected error:', error);
    process.exit(1);
  }
}

// Run the script
createTestClient()
  .then(() => {
    console.log('✨ All done!\n');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
