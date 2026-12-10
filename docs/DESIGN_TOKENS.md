# QUESTION ARCHIVE — DESIGN_TOKENS V1.0

本文件把 DESIGN_SPEC 的视觉方向转为可复用前端变量。品牌决策以 DESIGN_SPEC 为准。

```css
:root {
  --color-ivory: #F3EDE2;
  --color-charcoal: #272421;
  --color-oxblood: #9D382F;
  --color-terracotta: #D56A45;
  --color-gold: #D7BD83;
  --color-sage: #A5A58B;
  --color-white: #FFFCF6;
  --color-border: #D8CCBC;
  --color-muted: #81786E;

  --color-category-ai: #536B82;
  --color-category-society: #9D382F;
  --color-category-tech: #557C75;
  --color-category-growth: #C18B4E;
  --color-category-culture: #94739B;
  --color-category-other: #89847A;

  --font-cn-serif: "Source Han Serif SC", "Noto Serif SC", "Songti SC", serif;
  --font-cn-sans: "Source Han Sans SC", "Noto Sans SC", "Microsoft YaHei", sans-serif;
  --font-cn-note: "LXGW WenKai", "Kaiti SC", serif;
  --font-en-display: "Playfair Display", Georgia, serif;
  --font-en-editorial: "Instrument Serif", Georgia, serif;
  --font-en-meta: "Space Grotesk", Arial, sans-serif;
  --font-en-sans: "DM Sans", Arial, sans-serif;

  --text-xs: .75rem;
  --text-sm: .875rem;
  --text-base: 1rem;
  --text-lg: 1.125rem;
  --text-xl: 1.25rem;
  --text-2xl: 1.5rem;
  --text-3xl: 2rem;
  --text-4xl: 2.5rem;

  --space-1: .25rem;
  --space-2: .5rem;
  --space-3: .75rem;
  --space-4: 1rem;
  --space-5: 1.25rem;
  --space-6: 1.5rem;
  --space-8: 2rem;
  --space-10: 2.5rem;
  --space-12: 3rem;
  --space-16: 4rem;
  --space-20: 5rem;

  --radius-tag: 4px;
  --radius-button: 5px;
  --radius-card: 8px;
  --radius-featured: 12px;
  --radius-dialog: 12px;

  --shadow-card: 0 8px 24px rgb(39 36 33 / 7%);
  --shadow-dialog: 0 18px 56px rgb(39 36 33 / 18%);

  --sidebar-expanded: 240px;
  --sidebar-collapsed: 72px;
  --content-max-width: 1440px;

  --motion-fast: 150ms;
  --motion-card: 200ms;
  --motion-dialog: 220ms;
  --motion-page: 250ms;
  --motion-sidebar: 250ms;
  --motion-chart: 600ms;
  --ease-standard: cubic-bezier(.2, 0, 0, 1);
}
```

## 字号参考
| 场景 | 桌面 | 移动端 |
|---|---:|---:|
| 首页主标题 | 56–76px | 36–44px |
| 页面标题 | 34–42px | 28–32px |
| 档案标题 | 28–36px | 24–30px |
| 模块标题 | 20–24px | 18–22px |
| 正文 | 15–17px | 15–16px |
| 辅助文字 | 12–14px | 12–13px |

## 使用规则
页面背景优先 Ivory，正文 Charcoal，主要操作 Oxblood；Terracotta 局部强调，Gold 用于编号和细线。状态颜色必须配合文字。正文不使用低对比度金色。

Hover 使用轻微色差、阴影或位移，不叠加过多效果。Focus-visible 必须清晰。Active 可轻微下压但不能导致布局跳动。Disabled 明确不可用。Loading 防止重复提交。纸张纹理低对比，不得影响可读性。

页面和组件优先引用变量，不重复硬编码颜色、间距和动效时长。新增 token 必须有明确用途并更新本文件。
