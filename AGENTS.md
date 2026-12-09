# 博客项目协作指南

## 本地开发

```bash
pnpm install        # 安装依赖，随后自动运行 nuxt prepare
pnpm dev            # 启动开发服务，默认地址为 http://localhost:3000
pnpm build          # 生产构建
pnpm generate       # 导出静态站点
pnpm preview        # 预览生产构建
```

`package.json` 未提供测试、代码检查或类型检查脚本。

## 设计迭代与验收

- 样式迭代阶段只做用户要求的改动。等用户要求测试或验收时，再按需运行测试、类型检查、HTTP 冒烟检查或生产构建。
- 验收时运行下文与改动相关的检查和生产构建。如果开发服务正在运行，将 `NUXT_BUILD_DIR` 指向 `.cache/` 下的独立目录，避免构建覆盖开发服务使用的 `.nuxt/` 文件。
- 仅在用户明确要求时打开浏览器预览。

## 界面设计原则

- 极简是项目的设计原则之一。让读者快速看懂当前页面、能做什么、点击后会到哪里。主要操作用直接、容易理解的文字，并提供清晰的悬停和键盘焦点反馈。
- 通过清楚的内容层级、稳定的对齐、留白和现有的自然配色体现质感。避免模板化的视觉装饰、为动而动的效果，以及与内容无关的生成式素材。
- 每个标签、图标和标题都要有明确用途。保留帮助识别内容、导航、筛选或操作的元素，删减不可交互的重复标签、装饰编号和同义的中英文标题。

## 改动范围与一致性

- 按用户指定的范围修改。更换图片或调整构图时，只改图片引用、裁切位置及所需的图片资源。保留现有布局、卡片比例、悬停和键盘焦点行为，除非用户要求调整这些行为。
- 同一组卡片或其他同类组件使用统一的尺寸、间距、圆角、文字层级和交互反馈。共用行为放在共用样式中。首页「探索主题」的所有卡片使用相同的悬停放大效果，各图片可按构图设置自己的裁切位置。
- 修改前查看同一文件和相邻组件的写法。沿用现有命名、缩进、引号、分号、属性顺序和组件组织方式。优先复用现有组件、工具类和设计变量，避免引入功能相同的写法或顺手格式化无关代码。
- 完成修改前检查差异，对照同组组件确认样式和交互仍一致，并确认每项差异都对应用户的请求。

## 首页设计偏好

- 视觉调整限于用户指定的元素。调整首页主题入口时，保留首屏原有的深绿背景、标题和整体布局。
- 「探索主题」在桌面端放在首屏右下角，手机端放在首屏文案下方。按钮采用直角、低饱和雾绿底色、米白衬线字和细下箭头，点击跳到 `#explore-topics`。
- 首页第一排通过文章头部的 `featured` 字段固定精选内容。在用户要求更换封面前沿用现图，换图时使用用户提供的本人实拍照片。

## 项目结构

- `content/` 按分类标识存放文章，文章头部字段遵循 `content.config.ts` 中的定义。
- `content.config.ts` 定义 `posts` 文章集合，分类取值来自 `CATEGORY_SLUGS`。
- `composables/useCategories.ts` 定义首页、导航和分类页共用的分类，须与文章集合的分类定义同步。
- `composables/useTopics.ts` 定义各分类下的主题。菜单通过 `getAvailableTopics` 仅显示已有发布文章的主题，技术标签用于独立筛选。
- `pages/` 按文件组织路由。
  - `index.vue` 是首页。
  - `[category]/index.vue` 是分类列表页。
  - `[category]/[...slug].vue` 是文章详情页，支持多级路径。
  - `[category]/tag/[tag].vue` 是按技术标签筛选的文章列表。
  - `[category]/topic/[topic].vue` 是主题列表页，可通过 `?tag=` 在主题内筛选。
  - `search.vue` 是浏览器端全文搜索页。
  - `about.vue` 是静态的关于页。
- `assets/css/main.css` 是 Tailwind CSS v4 的样式入口，包含主题变量和正文样式覆盖。

## 配置约定

- `nuxt.config.ts` 中的 `ui: { fonts: false }` 关闭 Nuxt UI 的自动字体管理。`colorMode.classSuffix: ''` 使深色模式使用 `dark` 类名，样式使用 `dark:` 前缀。
- Nuxt UI 的中性色在 `app.config.ts` 中配置，主色由 `assets/css/main.css` 中的 `--ui-primary` 按配色模式设置。
- `tsconfig.json` 继承自动生成的 `.nuxt/tsconfig.json`，请保留现有继承配置。
- 安装依赖后的 `postinstall` 脚本会运行 `nuxt prepare`，生成类型工具所需的项目配置和类型声明。

## 文章编写

- 将文章存为 `content/<category>/` 下的 `.md` 文件。文章头部必填 `title`、`date`、`category` 和 `topic`，选填 `description`、`tags`、`cover`、`draft` 和 `featured`。主题须属于所选分类。
- 主题标识和编写示例见 `docs/content-organization.md`。验收时运行 `node --test tests/topics.test.mjs` 检查文章字段和主题可见性，路由检查应覆盖主题页及按标签组合筛选。
- 文章的 `cover` 用于列表卡片和分享预览。首页专用封面在 `pages/index.vue` 中配置，详情页插图写在正文相应段落。
- 旧路由 `/fullstack/**` 会重定向到 `/backend/**`。移动文章时同步更新站内链接。

## 主要依赖

- `better-sqlite3` 是 Nuxt Content 使用的 SQLite 原生模块。`package.json` 中的 `pnpm.onlyBuiltDependencies` 允许其执行安装构建脚本。
- `@nuxt/content` v3 使用 `queryCollection('posts')` 查询文章。旧版的 `queryContent` 已弃用。
- `@nuxt/ui` v3 提供 `UButton`、`UIcon` 等可自动导入的组件。项目使用 `NuxtLink` 导航，用 `useColorMode` 管理配色模式。
- `tailwindcss` v4 使用 `@import`、`@plugin` 和 `@theme` 指令。

## 生成目录

- `.nuxt/`、`.output/`、`.data/`、`.cache/`、`dist/` 和 `node_modules/` 均已由 Git 忽略，可重新生成。
- 内容数据库位于 `.data/content/contents.sqlite`，可运行 `pnpm dev` 或 `pnpm build` 重建。
