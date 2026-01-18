const express = require('express');
const path = require('path');
const cors = require('cors');
const dotenv = require('dotenv');

// 加载环境变量
dotenv.config();

const app = express();
const port = process.env.PORT || 8080;

app.use(cors());
app.use(express.json());

// 静态文件服务 - 前端产物
app.use(express.static(path.join(__dirname, 'dist')));

// API 路由 (这里为了简单，直接引入编译后的后端逻辑)
// 注意：在实际部署中，可能需要更复杂的入口处理
const apiRoutes = require('./server/dist/routes/api').default;
app.use('/api', apiRoutes);

// 所有其他请求返回前端 index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

app.listen(port, () => {
  console.log(`BFF + Frontend server running on port ${port}`);
});
