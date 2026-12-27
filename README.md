# InkNotes · 英文笔迹工作室

把英文段落排成手写风格的笔记。下载一个 HTML 文件，双击打开，断网也能用。

**[下载离线版 InkNotes.html](https://github.com/xiaohongfa/InkNotes/releases/latest/download/InkNotes.html)**  ·  [版本与校验值](https://github.com/xiaohongfa/InkNotes/releases/latest)  ·  [English](#english)

## 从第一张笔记开始

1. 用 Chrome 或 Edge 打开下载的 `InkNotes.html`。如果浏览器显示源代码，请保存文件后从本地打开。
2. 粘贴英文或导入 UTF-8 TXT，点击「生成笔记」。调整字高、行距、笔尖、倾斜和字形变化，再生成一次即可预览。
3. 需要单页时选「下载本页摄影图」或「下载平面 PNG」。长文用「摄影 ZIP」或「平面 ZIP」，每页单独保存为 PNG。

**分享前留意**，ZIP 中还包含原文 `source.txt` 和带有原文、参数、修订记录的 `manifest.json`。只想分享图片时，请先解压并选取 PNG。

<p align="center"><img src="preview.png" width="440" alt="笔记长页示例，英文短文记录了校园长椅一天的变化"></p>

## 可调选项

- **笔记长页**。默认使用实拍空白本，另有程序生成的素纸长页。两种模式的左右页共用一组横线。逐页变化会调整取景、透视和明暗，取消勾选可固定构图。摄影输出最高为 2 倍分辨率。
- **修订**。选中原文，点击「划掉选区」。可以单笔或双笔划线。编辑原文会清除选区。自动模拟涂改默认关闭，开启后会在部分单词前加一段划掉的误写，可能改变分页。
- **复现**。在相同浏览器内沿用同一份原文、参数和种子。跨浏览器或系统的字体和抗锯齿效果可能不同。
- **字符范围**。英文、数字和常用标点有专用笔轨，部分其他字符使用系统字体。界面会列出回退字符。核验清单检查文本序列，不能代替逐页检查。

适合整理阅读笔记、设计学习材料和演示排版。输出是合成笔迹，课程使用请遵守所在学校的要求。应用在本机浏览器处理输入，不需要账户、API 或服务器。页面中的参考资料链接仅在点击后打开。

## 开发与测试

修改 `index.template.html`、`glyphs.js` 或 `engine.js` 后，用 Python 3.10+ 重新构建。构建只用标准库，会把实拍空白本（paper-real.jpg）、两张生成式空白纸张素材（paper-angle.jpg、paper-plate.jpg）及脚本嵌入 HTML。请同时提交重新生成的文件。

```sh
python build.py
```

开发测试需要 Node.js 20+。安装的 Canvas 依赖只用于测试，最终用户无需安装。

```sh
npm ci
npm test
```

测试覆盖字符序列、分页、修订、种子复现、平面 PNG、ZIP 和三维渲染。测试图和压缩包写入本地工作目录，已由 Git 忽略。涉及浏览器的修改请另用实际浏览器检查预览、翻页、下载和离线使用。

## English

InkNotes turns English text into handwriting-style notebook pages in your browser. [Download the standalone HTML](https://github.com/xiaohongfa/InkNotes/releases/latest/download/InkNotes.html), open it locally in Chrome or Edge, paste text, then click **生成笔记**. The interface is in Chinese. Choose **下载本页摄影图** for one notebook image or **摄影 ZIP** for all pages. ZIP exports include your original text and a JSON manifest. Share only the PNGs if the original text is private.

The app uses synthetic pen strokes and local Canvas rendering. No sign-in, runtime installation or API key is needed. Follow applicable course rules when using generated material.

## License

[MIT](LICENSE) · InkNotes contributors
