const { execSync } = require('child_process');

// Auto-fix tenant if environment variable is set
if (process.env.AUTO_FIX_TENANT === 'true') {
  console.log('🔧 Auto-fixing tenant due to AUTO_FIX_TENANT=true');
  try {
    require('./quick-railway-fix.js')();
  } catch (error) {
    console.error('❌ Auto-fix failed:', error.message);
  }
}

// Start main application
require('./dist/main.js');
