const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

// OLD DATABASE (where data currently is)
const OLD_DB_URL = 'https://ngnskohzqijcmyhzmwnm.supabase.co';
const OLD_DB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5nbnNrb2h6cWlqY215aHptd25tIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2NDk3Mjk3MiwiZXhwIjoyMDgwNTQ4OTcyfQ.CP66293EB_UY_8eykav0AEE-tziT6WpgfpyjA6cv2tw';

// NEW DATABASE (aws-0-us-west-2.pooler.supabase.com)
const NEW_DB_URL = 'https://ulbzmgmxrqyipclrbohi.supabase.co';
const NEW_DB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVsYnptZ214cnF5aXBjbHJib2hpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MzA1MDE3OSwiZXhwIjoyMDc4NjI2MTc5fQ.LdMPrz04SRxAJgin-vAgABi4vd8uUiKqjWZ6ZJ1t9B4';

const oldDb = createClient(OLD_DB_URL, OLD_DB_KEY);
const newDb = createClient(NEW_DB_URL, NEW_DB_KEY);

const TABLES = [
  'Candidate_Master',
  'Screening_Log',
  'Interview_Log',
  'VA_Hours_Log',
  'AI_Candidate_Profiles',
  'Training_Resources',
  'Tasks'
];

async function migrateTable(tableName) {
  console.log(`\n━━━ ${tableName} ━━━`);
  
  try {
    // Export from old DB
    console.log(`📤 Exporting from old database...`);
    const { data: oldData, error: exportError } = await oldDb
      .from(tableName)
      .select('*');
    
    if (exportError) {
      console.log(`❌ Export failed: ${exportError.message}`);
      return;
    }
    
    console.log(`✅ Exported ${oldData.length} rows`);
    
    if (oldData.length === 0) {
      console.log(`⚠️  Table is empty, skipping`);
      return;
    }
    
    // Import to new DB
    console.log(`📥 Importing to new database...`);
    const { error: importError } = await newDb
      .from(tableName)
      .insert(oldData);
    
    if (importError) {
      console.log(`❌ Import failed: ${importError.message}`);
      // Save to file as backup
      fs.writeFileSync(`${tableName}_backup.json`, JSON.stringify(oldData, null, 2));
      console.log(`💾 Saved backup to ${tableName}_backup.json`);
    } else {
      console.log(`✅ Imported ${oldData.length} rows successfully`);
    }
    
  } catch (err) {
    console.log(`❌ Error: ${err.message}`);
  }
}

async function migrate() {
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('🔄 DATABASE MIGRATION');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  
  for (const table of TABLES) {
    await migrateTable(table);
  }
  
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('✅ Migration complete!');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
}

// Check if user filled in credentials
if (OLD_DB_URL.includes('PASTE') || OLD_DB_KEY.includes('PASTE')) {
  console.log('\n❌ ERROR: You need to fill in your OLD database credentials!');
  console.log('\nEdit migrate-database.js and replace:');
  console.log('- OLD_DB_URL: Your old Supabase URL');
  console.log('- OLD_DB_KEY: Your old service role key\n');
  process.exit(1);
}

migrate();
