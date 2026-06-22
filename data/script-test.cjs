const http = require('http');

const data = JSON.stringify({ name: 'Test Category Updated' });

const options = {
  hostname: 'localhost',
  port: 3000,
  path: '/api/admin/tags/test-category',
  method: 'PUT',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': data.length,
    'x-user-uid': 'UG1wWHPrxnRdPyhHoRDW5LXipqN2'
  }
};

const req = http.request(options, res => {
  console.log(`statusCode: ${res.statusCode}`);
  res.on('data', d => { process.stdout.write(d) });
});

req.write(data);
req.end();
