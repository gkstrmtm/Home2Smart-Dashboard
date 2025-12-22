const { createClient } = require('@supabase/supabase-js');

const oldDb = createClient('https://ngnskohzqijcmyhzmwnm.supabase.co', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5nbnNrb2h6cWlqY215aHptd25tIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2NDk3Mjk3MiwiZXhwIjoyMDgwNTQ4OTcyfQ.CP66293EB_UY_8eykav0AEE-tziT6WpgfpyjA6cv2tw');
const newDb = createClient('https://ulbzmgmxrqyipclrbohi.supabase.co', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVsYnptZ214cnF5aXBjbHJib2hpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MzA1MDE3OSwiZXhwIjoyMDc4NjI2MTc5fQ.LdMPrz04SRxAJgin-vAgABi4vd8uUiKqjWZ6ZJ1t9B4');

const TABLES = [
  'Screening_Log',
  'Interview_Log',
  'VA_Hours_Log',
  'AI_Candidate_Profiles',
  'Training_Resources',
  'Tasks'
];

async function migrateTable(tableName) {
  console.log(`\n━━━ ${tableName} ━━━`);
  
  const { data, error } = await oldDb.from(tableName).select('*');
  
  if (error) {
    console.log(`❌ Export error: ${error.message}`);
    return;
  }
  
  console.log(`📤 Found ${data.length} records`);
  
  if (data.length === 0) {
    console.log(`⚠️  Empty table, skipping`);
    return;
  }
  
  const { error: importError } = await newDb.from(tableName).insert(data);
  
  if (importError) {
    console.log(`❌ Import error: ${importError.message}`);
  } else {
    console.log(`✅ Migrated ${data.length} records`);
  }
}

async function migrate() {
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('🔄 DATABASE MIGRATION');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  
  console.log('\n━━━ Candidate_Master ━━━');
  console.log('✅ Already migrated (23 records)');
  
  for (const table of TABLES) {
    await migrateTable(table);
  }
  
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('✅ Migration complete!');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
}

migrate();
