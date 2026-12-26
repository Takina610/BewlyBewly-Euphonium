# BewlyBewly! Euphonium

[English](README.md) | [官话 - 简体中文](README-cmn_CN.md) | 官話 - 繁體中文 | [廣東話](README-jyut.md)

<p align="center" style="margin-bottom: 0px !important;">
<img width="320" alt="BewlyBewly! Euphonium logo" src="./assets/re_logo.png"><br/>
</p>

<p align="center">對您的 bilibili 頁面進行一些小改動。</p>

<p align="center"><img alt="GitHub Release" src="https://img.shields.io/github/v/release/Takina610/BewlyBewly-Euphonium"> <img alt="GitHub code size in bytes" src="https://img.shields.io/github/languages/code-size/Takina610/BewlyBewly-Euphonium"></p>

## 安裝

- Firefox 系瀏覽器：<https://addons.mozilla.org/zh-CN/firefox/addon/bewlybewly-euphonium/>
- Chromium 系瀏覽器：
  - Edge Add-ons：<https://microsoftedge.microsoft.com/addons/detail/bewlybewly-euphonium/pglklheknnakaimdmdbbbhpdphbdgcaa>

你也可以自行建置，或者從[發行版頁面](https://github.com/Takina610/BewlyBewly-Euphonium/releases)下載已打包好的建置。

### 從原始碼建置

```bash
bun install

bun run build          # Chromium 系瀏覽器 -> extension/
bun run build-firefox  # Firefox 系瀏覽器  -> extension-firefox/
```

### 載入未打包的擴充功能

- Chromium 系瀏覽器（Chrome、Edge、Brave 等）：開啟 `chrome://extensions`，開啟「開發人員模式」，點擊「載入未封裝項目」，選擇 `extension` 資料夾。
- Firefox 系瀏覽器：開啟 `about:debugging#/runtime/this-firefox`，點擊「載入臨時附加元件」，選擇 `extension-firefox/manifest.json`。

## 介紹

> [!IMPORTANT]
> BewlyBewly! Euphonium 主要著重於頁面調整和改良，而不是完善功能和提升效率。
>
> 由於考慮到效率和維護困難度，深色模式只會適應常用的頁面，而較少使用的頁面則不會支護。

> [!IMPORTANT]
> BewlyBewly! Euphonium 是 [BewlyBewly! Ave Mujica](https://github.com/VentusUta/BewlyBewly-AveMujica) 的一個個人分叉版本，而後者是 [BewlyBewly](https://github.com/BewlyBewly/BewlyBewly) [v0.40.6](https://github.com/BewlyBewly/BewlyBewly/releases/tag/v0.40.6) 一個 fork（分叉），目的是在原專案封存後提供其他更新和錯誤修復。

BewlyBewly! Euphonium 是一個針對 bilibili 的瀏覽器擴充功能，旨在透過重新設計 bilibili 的介面來提升用戶體驗。設計靈感來自於 YouTube、Vision OS 和 iOS，使介面更具視覺吸引力和用戶友好性。

該專案使用 [vitesse-webext](https://github.com/antfu/vitesse-webext) 範例進行開發。如果沒有此範例，可能無法開發出此專案。

## 貢獻與建置專案

見 [docs/CONTRIBUTING-cmn_TW.md](https://github.com/Takina610/BewlyBewly-Euphonium/blob/main/docs/CONTRIBUTING-cmn_TW.md)

## 鳴謝

- [vitesse-webext](https://github.com/antfu/vitesse-webext)——此專案所用的範例
- [BewlyBewly! Ave Mujica](https://github.com/VentusUta/BewlyBewly-AveMujica)——本專案所基於的分叉
- [UserScripts/bilibiliHome](https://github.com/indefined/UserScripts/tree/master/bilibiliHome)、[bilibili-app-recommend](https://github.com/magicdawn/bilibili-app-recommend)——參考取得 access key 之方法
- [Bilibili-Evolved](https://github.com/the1812/Bilibili-Evolved)——部分功能的實現
- [bilibili-ambilight](https://github.com/iceorange-dev/bilibili-ambilight)——影片頁氛圍光效果的來源
- [Ambient light for YouTube™](https://github.com/WesselKroos/youtube-ambilight)——bilibili-ambilight 改編自的原項目
- [bilibili-API-collect](https://github.com/SocialSisterYi/bilibili-API-collect)

## 許可證

BewlyBewly! Ave Mujica採[AGPLv3](./LICENSE)許可證授權，並有以下三項附加條款（根據第7條b、c、d款）：

1. 本作品的所有副本或修改版本，均須保留顯著的版權聲明及對原始來源的作者署名。

2. 若散佈本軟體的修改版本，必須對軟體名稱進行可區分的修改（例如新增“-Modified”字尾），以明確標示其已被修改的狀態。

3. 未經版權持有者事先書面同意，不得使用原作者的項目名稱或相關資料，來為基於本軟體衍生的產品進行背書或推廣。