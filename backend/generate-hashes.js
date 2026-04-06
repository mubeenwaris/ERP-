const bcrypt = require('bcrypt');

async function generateHashes() {
  const adminHash = await bcrypt.hash('admin123', 10);
  const staffHash = await bcrypt.hash('staff123', 10);
  
  console.log('Admin hash:', adminHash);
  console.log('Staff hash:', staffHash);
}

generateHashes().catch(console.error);
