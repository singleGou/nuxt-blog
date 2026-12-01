---
title: "图解 Web 3D 基础：一盏灯里的坐标、模型、材质与交互"
description: "沿着一盏桌面小夜灯读懂坐标变换、三角网格、相机投影、材质、光照与射线拾取，再用 Three.js 把它做出来。"
date: "2026-12-01"
category: "web-3d"
topic: "graphics-basics"
featured: true
cover: "/images/xiamen-waterfront.jpg"
tags: ["Three.js", "WebGL", "三维图形"]
---

把一盏小夜灯放在桌上。推底座，整盏灯一起走；绕到背面，灯还在原处；按下开关，桌上多出一圈暖光。把这三个动作搬进网页，改的是三个不同的东西：物体的变换、相机的位置、光源的强度。下面就用这张桌子讲 Web 3D，最后把它搭出来。

## 坐标系：灯罩究竟在哪里？

![世界原点在左，底座沿 X 移动两个单位，灯罩中心仍在底座上方](/images/web-3d-basics/spaces.svg)

先把桌面当成方格纸。我们约定一个单位是一米，桌面中心是原点。Three.js 默认用右手坐标系。从正 Z 一侧朝原点看，X 向右，Y 向上，Z 朝自己。沿桌面推灯改 X 或 Z，抬高灯改 Y。转动相机以后，屏幕上的「右边」就未必对应世界的正 X 了。

搭灯还需要第二套尺子。把整盏灯建成一个组，让灯罩成为组的子对象。灯罩中心在组里的位置是 `(0, 0.48, 0)`。把组挪到世界坐标 `(2, 0, 0)`，灯罩的世界位置变成 `(2, 0.48, 0)`，读取它的 `position.x` 却仍是 0。前者回答「离桌面原点多远」，后者回答「离父对象原点多远」。需要前者时用 `getWorldPosition`。

这个加法只适合父对象单纯平移的情形。假设开关在底座右侧 0.3 米，把整灯绕 Y 轴转 90°，开关会跟着绕到底座的负 Z 一侧。计算时先对局部点应用自身的缩放、旋转和平移，再逐级应用父对象的变换。这串运算可以合成一个世界矩阵。做活动灯臂时，把父组原点放在铰链处，再把灯臂挂上去，旋转才会绕着螺丝走。

## 模型：一个球需要存下什么？

![球面的三角网络、三角面上的法线，以及三角形在纹理方格上的位置](/images/web-3d-basics/mesh.svg)

看灯罩外沿，贴近屏幕后能看出短短的直线段。常见实时模型用三角形拼表面。三个不共线的顶点就能确定一个平面；四个点则可能翘起一角。把一张方桌面拆成两个三角形，可以只存四个位置，再用六个索引指定两组三角形共享哪条对角线。球面的分段增加，轮廓会更圆，顶点处理的工作也随之增加。

顶点通常还带两份数据。**法线**描述表面朝向，参与明暗计算。球面各顶点的法线朝外，在三角形内部插值，就会得到平滑的明暗过渡，但外轮廓仍是原来的折线。**UV** 指定顶点落在二维图片的哪个位置。想把带字的贴纸贴到圆柱底座上，可以想象沿背面剪开一圈纸，摊平后安排文字。接缝两侧在模型上重合，在图片上却分别靠近左右边缘，所以同一个空间位置有时要存成两个顶点。

几何体保存这些数据，材质规定表面的外观，把两者组合起来才得到场景中的网格对象 `Mesh`。整盏灯可以由多个网格组成。换成美术导出的 GLB 时，加载结果通常也是一棵含多个节点的树。先看层级、包围盒和尺寸，再决定拾取哪个零件、绕哪里旋转。一个以毫米数值导出又被当作米解释的底座，足以把相机整个包进去。

## 相机：从桌上的米到屏幕上的像素

![透视相机侧视图，两条视线从相机向外张开，两盏同样大的灯处于不同距离](/images/web-3d-basics/camera.svg)

从图中相机的位置，分别向两盏灯的顶部和底部连线。远处那盏占的夹角更小，投到同一张画面上就更矮。这是透视投影。做家具尺寸对照图时可以用正交投影，同尺寸的平行物体沿观察方向拉远，画面尺寸仍然相同。

一个顶点走到屏幕上要换几次参照系。**模型变换**把它从零件送进世界；**视图变换**用相机当原点重新描述它；**投影变换**产生裁剪坐标。GPU 在裁剪后用坐标除以齐次分量 w，透视的远小近大就体现在这一步。最后视口把归一化坐标映射到画布。相机朝向、视野角和画布宽高比共同决定构图。画布从横屏变成竖屏时，应同步更新相机的 aspect 与投影矩阵，否则圆灯罩会被拉成椭圆。

近平面和远平面限定可见深度。相机贴近灯罩时，表面突然被切出一个洞，先检查近平面有没有穿进去。桌面上若贴着一张完全共面的平面，两者还可能争夺同一个像素，转动视角时交替闪烁。深度缓冲靠有限精度决定谁在前面；合理收紧裁剪范围能改善精度，共面几何本身则应消除重叠或使用适当的深度偏移。

## 材质：同一束光落在釉面和磨砂面上

![同样的球体与光照，左侧高光小而集中，右侧高光宽而柔和](/images/web-3d-basics/material.svg)

拿一只上釉的杯子靠近窗边，杯身会映出一小块亮窗。换成磨砂杯，同一块亮窗散开了。标准材质的 **roughness（粗糙度）** 控制这一差别。调低时反射更集中，调高时更模糊。**metalness（金属度）** 则描述另一件事。塑料、木头、普通陶瓷可从 0 起步，裸露金属可从 1 起步。上釉的陶瓷也有很亮的高光，把它做亮只需先调粗糙度。

颜色贴图决定哪里有颜料，粗糙度贴图决定哪里被手摸得发亮，法线贴图让细小凹凸改变受光方向。用法线贴图做底座上的刻字，斜光下能看到笔画，沿轮廓看却不会多出一道凸边。加载贴图时还要区分颜色与数据：常见的 sRGB 颜色图片需要正确标记颜色空间，粗糙度和法线图保存的是数值，应按数据读取。

## 光照：灯罩亮了，桌面为什么还是暗的？

![左侧平行光塑造灯罩明暗，右侧暖色点光照亮附近桌面](/images/web-3d-basics/light.svg)

窗外的太阳很远，落在小桌各处的光线方向近似相同，可以用方向光。把主光从正面移到侧上方，球体朝光的一侧变亮，背光的一侧变暗，人眼由此读出体积。漫反射的一个基本量是单位法线与指向光源方向的点积：迎光时接近 1，擦过表面时接近 0。再加一点天空和地面方向的补光，暗面也能看出形状。

夜灯本身适合用点光源。它向周围发光，理想点光源的照度随距离平方反比衰减，距离翻倍，正对光源的同一小块桌面收到的直接照度约剩四分之一。案例把灯罩的自发光和点光源绑到一个开关上。前者让灯罩像在发亮，后者才会照亮附近的桌面。这是对透光灯罩的简化模拟。

还要区分背光和投影。球背面的暗部来自朝向；桌子上被底座挡住的阴影来自遮挡。在 Three.js 的阴影贴图方案里，还需要开启渲染器阴影，让合适的光源生成阴影、物体投射阴影、桌面接收阴影。每个投影光源都可能引入额外绘制，小案例先用明暗和桌面光斑交代体积。

## 交互：鼠标只有两个数，怎么选中三维灯罩？

![从相机穿过画布点击点的射线，先碰到灯罩，再继续穿向后方](/images/web-3d-basics/pick.svg)

鼠标报出的是网页坐标。先减掉画布左上角的位置，得到画布内的点击位置。假如画布是 800 × 400 个 CSS 像素，点在距左 600、距上 100 的地方，横向比例为 0.75，纵向为 0.25。把横向映到 −1 至 1，把向下增长的纵向翻过来，便得到 `(0.5, 0.5)`。即使高分屏上绘图缓冲区实际有 1600 像素宽，这一步也要用与鼠标坐标同单位的 CSS 尺寸。

透视相机的位置和这个点确定一条射线。用 `Raycaster` 与候选网格求交，结果按距离排列。如果只传灯罩，就只会得到灯罩的交点；如果希望前景物体能挡住点击，就要把遮挡物也纳入候选，再判断最近的命中对象。拖动观察则改变相机。案例会记录按下和松开的位置，移动明显时视为拖动，避免绕着灯转了一圈，松手却把灯关了。

## 最后把场景搭起来

桌面铺在 XZ 平面，底座和灯罩共用一个父组。相机对着灯罩，主光负责塑形，点光源由开关控制。静止时画一帧就够了，拖动、切换或画布变大时再请求重画。以后加入持续转动的风扇，才需要连续渲染，并用每帧经过的秒数计算转角，避免高刷新率屏幕上转得更快。


把下面整段代码保存为 `night-light.html`，用支持 WebGL 2 的浏览器打开。示例需要联网加载 Three.js。若浏览器限制本地模块，可在文件所在目录运行 `python -m http.server 8000 --bind 127.0.0.1`，再访问 `http://127.0.0.1:8000/night-light.html`。可以拖动观察小夜灯，滚轮缩放，点击灯罩或按钮切换灯光。灯罩的自发光负责让它自己看起来亮起来，一盏点光源负责让桌面也变暖。两处变化共用一个开关状态。

看到灯之后，可以用编辑器搜索 `addPart` 找到模型是怎么搭的，搜索 `toggleLamp` 看开关改了哪两个值。`isOn` 用 `true` 和 `false` 记住开关状态，`!isOn` 把它翻到另一种状态。点击画布的处理在 `pointerup` 里，代码先确认指针移动量，再用射线检查有没有点中灯罩。

```html
<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>桌面小夜灯</title>
  <style>
    body { margin: 0 auto; max-width: 760px; padding: 24px; color: #23352b; background: #f5f2e9; font: 16px system-ui; }
    h1 { margin: 0; }
    #view { height: clamp(280px, 55vw, 460px); background: #e1e4da; }
    canvas { display: block; width: 100%; height: 100%; cursor: grab; }
    canvas:active { cursor: grabbing; }
    button { margin-top: 16px; min-height: 44px; border: 0; padding: 0 16px; background: #304d3b; color: #fff; font: inherit; cursor: pointer; }
    button[aria-pressed="true"] { background: #496b54; }
    button:focus-visible { outline: 2px solid #304d3b; outline-offset: 4px; }
  </style>
  <script type="importmap">
    {
      "imports": {
        "three": "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js",
        "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/"
      }
    }
  </script>
</head>
<body>
  <h1>桌面小夜灯</h1>
  <p>拖动观察，点击灯罩或使用下方按钮开关灯。</p>
  <div id="view"></div>
  <button id="light-switch" type="button" aria-pressed="false">灯光开关</button>

  <script type="module">
    import * as THREE from 'three'
    import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

    const view = document.querySelector('#view')
    const lightSwitch = document.querySelector('#light-switch')
    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#e1e4da')

    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 30)
    camera.position.set(2.6, 1.8, 3.6)

    const renderer = new THREE.WebGLRenderer({ antialias: true })
    const canvas = renderer.domElement
    canvas.setAttribute('aria-label', '桌面小夜灯三维视图')
    view.appendChild(canvas)

    const controls = new OrbitControls(camera, canvas)
    controls.target.set(0, 0.35, 0)
    controls.enablePan = false
    controls.minDistance = 1.8
    controls.maxDistance = 7
    controls.maxPolarAngle = Math.PI / 2
    controls.update()

    const lamp = new THREE.Group()
    scene.add(lamp)

    function addPart(geometry, material, y) {
      const part = new THREE.Mesh(geometry, material)
      part.position.y = y
      lamp.add(part)
      return part
    }

    addPart(
      new THREE.CylinderGeometry(0.43, 0.48, 0.16, 32),
      new THREE.MeshStandardMaterial({ color: '#476451', roughness: 0.55 }),
      0.08,
    )

    const shadeMaterial = new THREE.MeshStandardMaterial({
      color: '#efe5ce',
      emissive: '#ff9c49',
      emissiveIntensity: 0,
      roughness: 0.8,
    })
    const shade = addPart(new THREE.SphereGeometry(0.35, 32, 16), shadeMaterial, 0.48)

    const table = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 30),
      new THREE.MeshStandardMaterial({ color: '#d1d6c9', roughness: 0.9 }),
    )
    table.rotation.x = -Math.PI / 2
    scene.add(table)

    scene.add(new THREE.HemisphereLight('#ffffff', '#767b67', 1.5))
    const key = new THREE.DirectionalLight('#ffffff', 1.5)
    key.position.set(3, 4, 2)
    scene.add(key)

    const glow = new THREE.PointLight('#ff9c49', 0, 3)
    glow.position.set(0, 0.46, 0)
    lamp.add(glow)

    function draw() {
      renderer.render(scene, camera)
    }

    function resize() {
      const width = view.clientWidth
      const height = view.clientHeight
      if (!width || !height) return

      const pixelRatio = Math.min(window.devicePixelRatio, 2)
      renderer.setSize(Math.round(width * pixelRatio), Math.round(height * pixelRatio), false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      draw()
    }

    let isOn = false
    function toggleLamp() {
      isOn = !isOn
      shadeMaterial.emissiveIntensity = isOn ? 0.9 : 0
      glow.intensity = isOn ? 10 : 0
      lightSwitch.setAttribute('aria-pressed', String(isOn))
      draw()
    }

    lightSwitch.addEventListener('click', toggleLamp)
    controls.addEventListener('change', draw)

    const pointer = new THREE.Vector2()
    const raycaster = new THREE.Raycaster()
    let tap = null

    canvas.addEventListener('pointerdown', event => {
      tap = event.isPrimary && event.button === 0
        ? { id: event.pointerId, x: event.clientX, y: event.clientY }
        : null
    })

    canvas.addEventListener('pointermove', event => {
      if (!tap || tap.id !== event.pointerId) return
      if (Math.hypot(event.clientX - tap.x, event.clientY - tap.y) > 5) tap = null
    })

    canvas.addEventListener('pointerup', event => {
      if (!tap || tap.id !== event.pointerId) return
      const moved = Math.hypot(event.clientX - tap.x, event.clientY - tap.y)
      tap = null
      if (moved > 5) return

      const rect = canvas.getBoundingClientRect()
      const x = (event.clientX - rect.left) / rect.width
      const y = (event.clientY - rect.top) / rect.height
      if (x < 0 || x > 1 || y < 0 || y > 1) return

      pointer.set(x * 2 - 1, 1 - y * 2)
      raycaster.setFromCamera(pointer, camera)
      const [hit] = raycaster.intersectObject(lamp, true)
      if (hit?.object === shade) toggleLamp()
    })

    canvas.addEventListener('pointercancel', () => { tap = null })
    new ResizeObserver(resize).observe(view)
    resize()
  </script>
</body>
</html>
```

### 跑起来后，按这个顺序改一遍

1. **摆物体。** 把球形灯罩的中心高度从 `0.48` 改成 `0.65`。刷新后灯罩会悬空。试着加一个细圆柱，接上底座和灯罩，再把它也加到 `lamp` 组里。
2. **分辨两种亮。** 点亮时分别只改 `shadeMaterial.emissiveIntensity` 和 `glow.intensity`，看哪一个管灯罩，哪一个管桌面。点光源离桌面越远，桌面上那一圈亮色通常越弱。
3. **换点选目标。** 把创建圆柱底座的那一行从 `addPart(` 改成 `const base = addPart(`，再把 `hit?.object === shade` 改成 `hit?.object === base`。这时点底座才会换光。继续拖动相机，确认拖的过程不会误触开关。
4. **缩小浏览器窗口。** 灯罩应该还是圆的。可以在 `camera.updateProjectionMatrix()` 前暂时加上 `//`，保存、刷新后再观察。这个实验能看出画布尺寸更新以后，相机也得重新计算投影。试完记得去掉这两个斜杠。

这几个改动都能做出来，就可以把小夜灯换成自己的模型。用建模工具导出 `.glb` 后，通过 `GLTFLoader` 加载，再用同一套方法摆位置、调相机和找可点选的部件。模型跨文件加载时，用本地 HTTP 服务打开页面。拿到模型先确认单位、朝向和原点，画面上有多个部件时再逐个做交互。[Three.js GLTFLoader 文档](https://threejs.org/docs/pages/GLTFLoader.html)
