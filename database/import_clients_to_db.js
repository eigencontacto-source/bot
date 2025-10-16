const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Load environment variables
require('dotenv').config({ path: path.join(__dirname, '../backend/.env') });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials in .env file');
  console.error('Required: SUPABASE_URL and SUPABASE_SERVICE_KEY (or SUPABASE_ANON_KEY)');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function importClients() {
  try {
    console.log('📖 Reading clients_import.json...');
    const jsonPath = path.join(__dirname, 'clients_import.json');
    const rawData = fs.readFileSync(jsonPath, 'utf-8');
    const data = JSON.parse(rawData);

    if (!data.clients || !Array.isArray(data.clients)) {
      throw new Error('Invalid JSON structure: missing clients array');
    }

    console.log(`\n✅ Found ${data.clients.length} clients to import\n`);

    let successCount = 0;
    let errorCount = 0;

    for (const client of data.clients) {
      try {
        // Prepare notes data
        const notesData = {
          businessInfo: client.businessInfo,
          sessions: client.sessions,
          preferredCategories: client.preferredCategories,
          tools: client.tools,
          challenges: client.challenges
        };

        // Check if client already exists
        const { data: existing, error: checkError } = await supabase
          .from('clients')
          .select('id, username')
          .eq('username', client.username)
          .single();

        if (existing) {
          console.log(`⚠️  Client "${client.businessInfo.companyName}" (${client.username}) already exists, updating...`);
          
          // Update existing client
          const { error: updateError } = await supabase
            .from('clients')
            .update({
              notes: JSON.stringify(notesData),
              password_hash: client.password_hash
            })
            .eq('id', existing.id);

          if (updateError) {
            throw updateError;
          }
          console.log(`   ✓ Updated successfully\n`);
        } else {
          // Insert new client
          const { error: insertError } = await supabase
            .from('clients')
            .insert({
              username: client.username,
              password_hash: client.password_hash,
              notes: JSON.stringify(notesData)
            });

          if (insertError) {
            throw insertError;
          }
          console.log(`✅ Imported: ${client.businessInfo.companyName} (${client.username})`);
        }

        successCount++;
      } catch (error) {
        errorCount++;
        console.error(`❌ Error importing ${client.businessInfo.companyName}:`, error.message);
      }
    }

    console.log('\n' + '='.repeat(50));
    console.log(`\n📊 Import Summary:`);
    console.log(`   ✅ Successful: ${successCount}`);
    console.log(`   ❌ Failed: ${errorCount}`);
    console.log(`   📈 Total: ${data.clients.length}\n`);

    if (successCount > 0) {
      console.log('🎉 Import completed successfully!');
      console.log('\n💡 Test login credentials (format: {companyname}123):');
      console.log('   Example usernames:', data.clients.slice(0, 3).map(c => `${c.username}`).join(', '));
    }

  } catch (error) {
    console.error('\n❌ Fatal error during import:', error);
    process.exit(1);
  }
}

// Run the import
console.log('🚀 Starting client data import to Supabase...\n');
importClients().then(() => {
  console.log('\n✨ Done!');
  process.exit(0);
});
