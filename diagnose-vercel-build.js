/**
 * Diagnostic script to check Vercel build configuration
 * Run: node diagnose-vercel-build.js
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Vercel Build Configuration Diagnostic\n');
console.log('='.repeat(60));

// Check 1: Root directory structure
console.log('\n1️⃣  ROOT DIRECTORY STRUCTURE');
console.log('-'.repeat(60));
const rootApp = path.join(__dirname, 'app');
const rootApi = path.join(__dirname, 'app', 'api');
const rootTrack = path.join(__dirname, 'app', 'api', 'track', 'route.ts');
const rootTest = path.join(__dirname, 'app', 'api', 'test', 'route.ts');

console.log(`Root app/ exists: ${fs.existsSync(rootApp) ? '✅' : '❌'}`);
console.log(`Root app/api/ exists: ${fs.existsSync(rootApi) ? '✅' : '❌'}`);
console.log(`Root app/api/track/route.ts exists: ${fs.existsSync(rootTrack) ? '✅' : '❌'}`);
console.log(`Root app/api/test/route.ts exists: ${fs.existsSync(rootTest) ? '✅' : '❌'}`);

if (fs.existsSync(rootTrack)) {
  const content = fs.readFileSync(rootTrack, 'utf8');
  const hasGet = content.includes('export async function GET');
  const hasPost = content.includes('export async function POST');
  console.log(`  └─ GET handler: ${hasGet ? '✅' : '❌'}`);
  console.log(`  └─ POST handler: ${hasPost ? '✅' : '❌'}`);
}

// Check 2: Backend directory structure
console.log('\n2️⃣  BACKEND DIRECTORY STRUCTURE');
console.log('-'.repeat(60));
const backendApp = path.join(__dirname, 'backend', 'app');
const backendApi = path.join(__dirname, 'backend', 'app', 'api');
const backendTrack = path.join(__dirname, 'backend', 'app', 'api', 'track', 'route.ts');

console.log(`Backend app/ exists: ${fs.existsSync(backendApp) ? '✅' : '❌'}`);
console.log(`Backend app/api/ exists: ${fs.existsSync(backendApi) ? '✅' : '❌'}`);
console.log(`Backend app/api/track/route.ts exists: ${fs.existsSync(backendTrack) ? '✅' : '❌'}`);

// Check 3: Package.json locations
console.log('\n3️⃣  PACKAGE.JSON CONFIGURATION');
console.log('-'.repeat(60));
const rootPkg = path.join(__dirname, 'package.json');
const backendPkg = path.join(__dirname, 'backend', 'package.json');

if (fs.existsSync(rootPkg)) {
  const pkg = JSON.parse(fs.readFileSync(rootPkg, 'utf8'));
  console.log(`Root package.json:`);
  console.log(`  └─ Name: ${pkg.name}`);
  console.log(`  └─ Has Next.js: ${pkg.dependencies?.next ? '✅' : '❌'}`);
  console.log(`  └─ Build script: ${pkg.scripts?.build || 'MISSING'}`);
}

if (fs.existsSync(backendPkg)) {
  const pkg = JSON.parse(fs.readFileSync(backendPkg, 'utf8'));
  console.log(`Backend package.json:`);
  console.log(`  └─ Name: ${pkg.name}`);
  console.log(`  └─ Has Next.js: ${pkg.dependencies?.next ? '✅' : '❌'}`);
  console.log(`  └─ Build script: ${pkg.scripts?.build || 'MISSING'}`);
}

// Check 4: Vercel configuration
console.log('\n4️⃣  VERCEL CONFIGURATION');
console.log('-'.repeat(60));
const rootVercel = path.join(__dirname, 'vercel.json');
const backendVercel = path.join(__dirname, 'backend', 'vercel.json');

console.log(`Root vercel.json exists: ${fs.existsSync(rootVercel) ? '✅' : '❌'}`);
if (fs.existsSync(rootVercel)) {
  const config = JSON.parse(fs.readFileSync(rootVercel, 'utf8'));
  console.log(`  └─ Content: ${JSON.stringify(config, null, 2)}`);
}

console.log(`Backend vercel.json exists: ${fs.existsSync(backendVercel) ? '✅' : '❌'}`);
if (fs.existsSync(backendVercel)) {
  const config = JSON.parse(fs.readFileSync(backendVercel, 'utf8'));
  console.log(`  └─ Content: ${JSON.stringify(config, null, 2)}`);
}

// Check 5: Next.js configuration
console.log('\n5️⃣  NEXT.JS CONFIGURATION');
console.log('-'.repeat(60));
const rootNext = path.join(__dirname, 'next.config.js');
const backendNext = path.join(__dirname, 'backend', 'next.config.js');

console.log(`Root next.config.js exists: ${fs.existsSync(rootNext) ? '✅' : '❌'}`);
console.log(`Backend next.config.js exists: ${fs.existsSync(backendNext) ? '✅' : '❌'}`);

// Check 6: .vercelignore
console.log('\n6️⃣  BUILD EXCLUSIONS');
console.log('-'.repeat(60));
const vercelignore = path.join(__dirname, '.vercelignore');
if (fs.existsSync(vercelignore)) {
  const content = fs.readFileSync(vercelignore, 'utf8');
  console.log(`.vercelignore exists: ✅`);
  console.log(`  └─ Content:\n${content.split('\n').map(l => `      ${l}`).join('\n')}`);
} else {
  console.log(`.vercelignore exists: ❌ (not found)`);
}

// Recommendations
console.log('\n' + '='.repeat(60));
console.log('📋 RECOMMENDATIONS');
console.log('='.repeat(60));

const hasRootApp = fs.existsSync(rootApp);
const hasBackendApp = fs.existsSync(backendApp);

if (hasRootApp && hasBackendApp) {
  console.log('\n⚠️  CONFLICT DETECTED: Both root and backend have app/ folders');
  console.log('\n🔧 SOLUTION OPTIONS:');
  console.log('\nOption A: Deploy from root (recommended if routes are in root/app/)');
  console.log('  1. Vercel Dashboard → Settings → General');
  console.log('  2. Set "Root Directory" to: (blank/empty)');
  console.log('  3. Ensure package.json is at root');
  console.log('  4. Redeploy');
  
  console.log('\nOption B: Deploy from backend folder');
  console.log('  1. Vercel Dashboard → Settings → General');
  console.log('  2. Set "Root Directory" to: backend');
  console.log('  3. Move routes from app/api/ to backend/app/api/');
  console.log('  4. Redeploy');
  
  console.log('\nOption C: Remove duplicate (if backend is legacy)');
  console.log('  1. Rename backend/ to backend_backup/');
  console.log('  2. Commit and push');
  console.log('  3. Redeploy');
}

if (hasRootApp && !hasBackendApp) {
  console.log('\n✅ Root app/ is the source of truth');
  console.log('  → Ensure Vercel Root Directory is blank/empty');
  console.log('  → Verify build logs show routes from app/api/');
}

if (!hasRootApp && hasBackendApp) {
  console.log('\n✅ Backend app/ is the source of truth');
  console.log('  → Ensure Vercel Root Directory is set to: backend');
  console.log('  → Verify build logs show routes from backend/app/api/');
}

console.log('\n' + '='.repeat(60));
console.log('✅ Diagnostic complete!');
console.log('\nNext steps:');
console.log('1. Check Vercel Dashboard → Settings → General → Root Directory');
console.log('2. Check latest deployment Build Logs for route list');
console.log('3. Compare route list with expected routes above');

