// PHASE 2: Verify route is included in build
// This checks if the route file exists and Next.js can find it

const fs = require('fs');
const path = require('path');

console.log('🔍 PHASE 2: VERIFYING BUILD INCLUDES ROUTE\n');
console.log('='.repeat(60));

const routePath = path.join(__dirname, 'backend', 'app', 'api', 'track', 'route.ts');
const routeExists = fs.existsSync(routePath);

console.log('Route file path:', routePath);
console.log('Route file exists:', routeExists ? '✅ YES' : '❌ NO');
console.log('');

if (routeExists) {
  const content = fs.readFileSync(routePath, 'utf8');
  console.log('Route file size:', content.length, 'bytes');
  console.log('Route file has GET export:', content.includes('export async function GET') ? '✅ YES' : '❌ NO');
  console.log('Route file has POST export:', content.includes('export async function POST') ? '✅ YES' : '❌ NO');
  console.log('');
  
  // Check for hard route proof
  if (content.includes('PHASE 3: HARD ROUTE PROOF')) {
    console.log('✅ Hard route proof code is present');
  } else {
    console.log('❌ Hard route proof code is NOT present');
  }
} else {
  console.log('❌ Route file does not exist at expected path!');
}

// Check Next.js structure
const appDir = path.join(__dirname, 'backend', 'app');
const appDirExists = fs.existsSync(appDir);

console.log('\nNext.js App Directory:');
console.log('  Path:', appDir);
console.log('  Exists:', appDirExists ? '✅ YES' : '❌ NO');

if (appDirExists) {
  const apiDir = path.join(appDir, 'api');
  const apiDirExists = fs.existsSync(apiDir);
  console.log('  api/ exists:', apiDirExists ? '✅ YES' : '❌ NO');
  
  if (apiDirExists) {
    const trackDir = path.join(apiDir, 'track');
    const trackDirExists = fs.existsSync(trackDir);
    console.log('  api/track/ exists:', trackDirExists ? '✅ YES' : '❌ NO');
  }
}

// Check package.json for build command
const packageJsonPath = path.join(__dirname, 'backend', 'package.json');
if (fs.existsSync(packageJsonPath)) {
  const pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
  console.log('\nBuild Configuration:');
  console.log('  Build command:', pkg.scripts?.build || 'NOT SET');
  console.log('  Framework:', 'Next.js (app directory)');
}

console.log('\n' + '='.repeat(60));
console.log('📊 VERDICT:');
if (routeExists && appDirExists) {
  console.log('✅ Route file exists in correct location');
  console.log('⚠️  If Vercel Root Directory is NOT set to "backend",');
  console.log('   Vercel will look for: app/api/track/route.ts (at repo root)');
  console.log('   But file is at: backend/app/api/track/route.ts');
  console.log('\n💡 ACTION REQUIRED:');
  console.log('   Set Vercel Root Directory to: backend');
} else {
  console.log('❌ Route file or directory structure is incorrect');
}

