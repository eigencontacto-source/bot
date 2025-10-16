import { supabase } from '../config/database';
import { hashPassword } from '../services/auth.service';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Script to import client data from the "Fichas de cliente Ecomsulting Bot" folder
 * 
 * Since the files are .docx, you'll need to manually extract the data first.
 * This script provides a template for importing structured client data.
 */

// Example client data structure (extracted from your Jas Vintage document)
// Password pattern: BusinessName#2025 (unique per client)
const clientsData = [
  {
    name: 'Jas Vintage',
    email: 'contact@jasvintage.com',
    username: 'jasvintage',
    password: 'JasVintage#2025', // Unique password based on business name
    businessInfo: {
      startDate: '2025-04-10',
      businessName: 'Jas Vintage',
      address: 'C/ grau sala ,10 Lloret de mar, 17310 Girona',
      website: 'https://jasvintage.com/',
      instagram: 'Jas.vintage',
      businessType: 'E-commerce / Tienda Online',
      monthlyRevenue: '$5,000 - $10,000/mes',
      experienceLevel: 'Intermedio (6 meses - 2 años)'
    },
    sessions: [
      {
        date: '2025-07-30',
        notes: 'Se le enseñó las buenas prácticas de como gestionar las campañas, demostró interés en saber como entender las métricas, Kenne le enseñó la calculadora.',
        topics: ['campaign-management', 'metrics', 'budget-calculator'],
        commitments: ['Enviar los videos de la teoría y como crear una campaña de venta advantage'],
        advisor: 'Kenne'
      },
      {
        date: '2025-06-25',
        notes: 'Hizo consulta sobre klaviyo de como hizo su nuevo popup (le quedo bien).',
        topics: ['klaviyo', 'popup'],
        advisor: ''
      }
    ],
    challenges: [
      'No ha vendido nada desde inicio',
      'Bajo ROAS en campañas',
      'Dificultad con idiomas múltiples',
      'Costos de envío altos'
    ],
    tools: {
      shopify: true,
      klaviyo: true,
      metaAds: true,
      hotjar: true,
      pixelInstalled: false
    },
    preferredCategories: ['Meta Ads', 'Email Marketing', 'Shopify Basics']
  },
  // Add more clients here with the same structure
  {
    name: 'Almanza Real',
    email: 'contact@almanzareal.com',
    username: 'almanzareal',
    password: 'AlmanzaReal#2025', // Unique password
    businessInfo: {
      startDate: '2025-01-15',
      businessName: 'Almanza Real',
      businessType: 'E-commerce / Tienda Online',
      experienceLevel: 'Principiante (0-6 meses)'
    },
    sessions: [],
    challenges: [],
    tools: {
      shopify: true
    },
    preferredCategories: ['Shopify Basics', 'Email Marketing']
  }
  // Continue adding other clients...
];

async function importClients() {
  console.log('🚀 Starting client import...\n');
  
  let successCount = 0;
  let errorCount = 0;
  const credentials: Array<{name: string, username: string, password: string, email: string}> = [];
  
  for (const clientData of clientsData) {
    try {
      // Check if client already exists
      const { data: existing } = await supabase
        .from('clients')
        .select('id, username')
        .eq('username', clientData.username.toLowerCase())
        .single();
      
      if (existing) {
        console.log(`⚠️  Client "${clientData.name}" already exists (${clientData.username})`);
        continue;
      }
      
      // Hash password
      const password_hash = await hashPassword(clientData.password);
      
      // Build notes JSON
      const notes = JSON.stringify({
        businessInfo: clientData.businessInfo,
        sessions: clientData.sessions || [],
        challenges: clientData.challenges || [],
        tools: clientData.tools || {},
        preferredCategories: clientData.preferredCategories || [],
        registrationDate: new Date().toISOString()
      });
      
      // Insert client
      const { data, error } = await supabase
        .from('clients')
        .insert({
          name: clientData.name,
          email: clientData.email,
          username: clientData.username.toLowerCase(),
          password_hash,
          client_identifier: clientData.username.toLowerCase(),
          status: 'active',
          notes
        })
        .select('id, name, username')
        .single();
      
      if (error) {
        console.error(`❌ Error importing "${clientData.name}":`, error.message);
        errorCount++;
      } else {
        console.log(`✅ Imported: ${clientData.name} (${clientData.username})`);
        successCount++;
        
        // Save credentials for later display
        credentials.push({
          name: clientData.name,
          username: clientData.username,
          password: clientData.password,
          email: clientData.email
        });
      }
      
    } catch (err: any) {
      console.error(`❌ Error with "${clientData.name}":`, err.message);
      errorCount++;
    }
  }
  
  console.log(`\n📊 Import Summary:`);
  console.log(`   ✅ Success: ${successCount}`);
  console.log(`   ❌ Errors: ${errorCount}`);
  console.log(`   📝 Total: ${clientsData.length}`);
  
  // Display credentials for sending to clients
  if (credentials.length > 0) {
    console.log(`\n\n📧 CLIENT CREDENTIALS - SEND TO EACH CLIENT`);
    console.log('='.repeat(70));
    credentials.forEach(client => {
      console.log(`\n👤 ${client.name}`);
      console.log(`   Email: ${client.email}`);
      console.log(`   Username: ${client.username}`);
      console.log(`   Password: ${client.password}`);
      console.log('-'.repeat(70));
    });
    
    console.log(`\n⚠️  IMPORTANT: Send these credentials securely to each client.`);
    console.log(`   Advise them to change their password after first login.`);
  }
}

// Run import
importClients()
  .then(() => {
    console.log('\n✨ Import complete!');
    process.exit(0);
  })
  .catch((err) => {
    console.error('❌ Import failed:', err);
    process.exit(1);
  });
