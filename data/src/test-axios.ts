import axios from 'axios';
axios.get('https://nettruyen.gg/trang-chu', {
  headers: {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36'
  }
}).then(res => console.log('Length:', res.data.length)).catch(err => console.error(err.message));
