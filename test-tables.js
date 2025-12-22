const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = 'https://ulbzmgmxrqyipclrbohi.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVsYnptZ214cnF5aXBjbHJib2hpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTczMjcyNjE5OCwiZXhwIjoyMDQ4MzAyMTk4fQ.qiw3O3rfmO2OjW18RrX_JYBMrD7K47u9IyWcuPRnCGE';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function checkTables() {
  console.log('\n');
  console.log('Checking if tables exist using Supabase client');
  console.log('\n');
  
  const tables = ['Candidate_Master', 'Training_Resources', 'VA_Hours_Log', 'Tasks'];
  
  for (const table of tables) {
    const { data, error } = await supabase.from(table).select('*').limit(1);
    
    if (error) {
      console.log(` ${table}: ${error.message}`);
    } else {
      console.log(` ${table}: EXISTS (${data.length} rows in sample)`);
    }
  }
  
  console.log('\n\n');
}

checkTables();
