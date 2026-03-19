const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

async function oneTimeFix() {
  console.log('🚀 One-time Railway Fix');
  
  // Check if fix has already been applied
  const fixFlagPath = path.join(__dirname, '.tenant-fix-applied');
  
  if (fs.existsSync(fixFlagPath)) {
    console.log('✅ Tenant fix already applied, skipping...');
    return;
  }

  try {
    console.log('🔧 Applying tenant fix...');
    
    // Import and run the fix
    const quickFix = require('./quick-railway-fix.js');
    await quickFix();
    
    // Mark fix as applied
    fs.writeFileSync(fixFlagPath, new Date().toISOString());
    console.log('✅ Fix applied successfully');
    
  } catch (error) {
    console.error('❌ Fix failed:', error.message);
    // Don't exit process, continue with normal startup
  }
}

// Run fix before starting main app
oneTimeFix().then(() => {
  console.log('🎯 Starting main application...');
  require('./dist/main.js');
}).catch(console.error);
