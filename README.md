# 鱼亦称 Lite / FishWeigh Lite

面向鱼塘现场逐桶称重的离线记录工具。直接打开 `index.html` 即可使用，无需安装依赖或注册账号。此目录是独立实现的轻量版，没有复制商业应用源码。

## 功能

- 连续记录鱼种、规格、毛重、皮重和单价，支持修改、补价、删除与撤销上一桶。
- 重量统一为公斤，精度为 0.1 kg。单价为人民币元/kg，精度为 0.01 元。
- 每桶金额四舍五入到分，再累计。空白单价标记为待补，零单价视为已计价。
- 按鱼种与规格汇总，单场最多 10000 桶。
- 自动尝试保存至本机 localStorage，失败会显示警告。
- 导出带 UTF-8 BOM 的 CSV，可用 Excel 打开。没有原生 XLSX 导出。
- 浏览器打印或保存 PDF。没有内置 PDF 引擎。
- JSON 完整备份与恢复。恢复前校验数据并重新计算金额。

## 本地运行

下载整个目录并解压后，双击 `index.html`。所有脚本和样式均为本地文件，没有 CDN、统计上报或远程接口。离线状态下也能加载。

部分浏览器限制 `file://` 下的本机存储。需要固定站点地址时，可在此目录运行 `python -m http.server 8765 --bind 127.0.0.1`，然后访问 `http://127.0.0.1:8765`。每次保持相同协议、主机与端口。此方式仅为本地预览，关闭服务后页面地址无法重新加载。

## 快速上手

1. 填鱼种、毛重与皮重，单价可稍后补。
2. 点击确认，下一桶会保留上一桶的鱼种、规格、皮重与单价。
3. 用修改按钮修正重量或补价，核对汇总与待补价数量。
4. 导出 JSON 备份，再打印报表或导出 CSV。

新开一场、导入覆盖和删除均会先确认。撤销上一桶会移除最近一桶且无法恢复。

## 数据与限制

请在重要现场结算前小量试用，双方核实秤上读数和单位。本工具采用手动输入，不连接电子秤，不实现双方云核对、账号、后台同步或多设备共享。日期使用记录时的系统时间，CSV 时间为 UTC ISO 格式。

清理浏览器、隐私模式、换设备或移动本地文件可能使本机记录无法读取。请下载 JSON 备份，勿把浏览器缓存作为唯一副本。存储读取失败时应用暂停自动保存以保护旧数据，新记录仅保留在内存。

## 测试

安装 Node.js 18 或更新版本后，运行 `npm test` 或 `node --test tests/core.test.js`。核心计算测试涵盖扣皮、精度、金额舍入、未计价、分类、CSV 公式转义和备份校验。

## 开发与贡献

`core.js` 包含纯计算与备份校验，`app.js` 包含交互与本机保存，`style.css` 包含响应式和打印样式。提交问题请附浏览器版本、复现步骤、预期结果与脱敏样例。改动计算规则请同步增加测试。

## License

本独立目录采用 MIT 许可证，见 `LICENSE`。不对鱼亦称商业应用或品牌授予许可。发布前请由项目所有者确认开源范围与许可证。

---

## English

FishWeigh Lite is an offline, browser-based fish weighing ledger. Open `index.html` after extracting the complete folder. No build step, account, external fonts, analytics, or network service is required.

Record species, grade, gross weight, tare and an optional price. Weight is measured in kilograms with one decimal place. Prices use CNY per kg with two decimal places. The app rounds each bucket amount to the nearest cent before summing totals. Unpriced rows remain visibly separate from zero-price rows.

Records are stored in the current browser when localStorage is available. Export JSON backups regularly. CSV works with spreadsheet applications. Use the browser print dialog to save a PDF. Cloud sync, automatic scale integration and native XLSX export are not included.

Run `node --test tests/core.test.js` to test the calculation and validation code. Contributions should include reproducible examples without personal or customer data. This independent project is offered under the MIT license. A working repository does not guarantee acceptance into any sponsorship program.
