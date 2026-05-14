import axios from 'axios';

const api = axios.create({
  // SUBSTITUA pelo seu IP que você viu no ipconfig
  baseURL: 'http://192.168.1.19:3000', 
  timeout: 5000,
});

export default api;