# 个人记账本

一个纯静态的 HTML + CSS + JavaScript 个人记账工具，可直接在浏览器打开使用，无需安装依赖或启动构建工具。

## 功能列表

- 添加收入、支出记录
- 删除单条记录
- 自动统计总收入、总支出、余额和记录数
- 按日期升序或降序排序
- 按类型、分类、关键词筛选
- 使用 localStorage 自动保存数据
- Canvas 图表展示支出分类占比
- 支持按月份查看支出占比
- 显示筛选合计、最大支出、日均支出
- 支持 JSON 数据导入和导出

## 技术栈

- HTML5
- CSS3
- JavaScript

## 相关技术

- Canvas 绘图
- localStorage 本地存储

## 本地运行

直接打开 `index.html` 即可使用。

也可以在项目目录启动一个本地静态服务：

```powershell
python -m http.server 4173
```

然后访问：

```text
http://localhost:4173/index.html
```
