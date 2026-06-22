const http = require('http');

const data = JSON.stringify({ id: 'test-category', name: 'Test Category' });

const options = {
  hostname: 'localhost',
  port: 3000,
  path: '/api/admin/tags',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': data.length,
    'x-user-uid': '1' // We need to check what user is admin
  }
};

const req = http.request(options, res => {
  console.log(`statusCode: ${res.statusCode}`);
  res.on('data', d => { process.stdout.write(d) });
});

req.write(data);
req.end();
