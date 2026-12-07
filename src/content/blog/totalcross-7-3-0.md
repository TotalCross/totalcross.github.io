---
# SPDX-FileCopyrightText: 2026 Amalgam Solucoes em TI Ltda.
# SPDX-License-Identifier: CC-BY-4.0

title: "TotalCross 7.3.0: Modern Java Toolchains and a More Flexible UI"
description: TotalCross 7.3.0 adds Java 17 class-file support, logical UI coordinates, a redesigned image pipeline, and updates across desktop, Android, and iOS.
subtitle: Java 8 lambdas, density-independent layouts, modern image rendering, and current platform toolchains come together in the 7.3.0 SDK.
publishDate: 2026-12-07
author: totalcross-team
language: en
tags:
  - Java
  - Embedded
  - Mobile
  - Cross-platform
categories:
  - Releases
draft: true
coverImage: /images/blog/totalcross-7-3-0-cover.png
crossPost:
  dev: false
  medium: false
---

TotalCross 7.3.0 brings a broad modernization to the SDK and runtime. It accepts more output from modern Java compilers, makes logical UI coordinates the default, rebuilds important parts of image loading and rendering, and updates desktop and mobile deployment paths.

The release is aimed at developers maintaining existing TotalCross applications as well as teams starting new embedded, mobile, and desktop projects. Here are the changes that matter when you upgrade.

## Modern Java compiler output, with a defined runtime boundary

You can compile applications with mainstream `javac` output through Java 17. This includes Java 8 lambdas and method references, common `LambdaMetafactory` output, Java 9 and later string concatenation, Java 11 and Java 17 class files, records, default and static interface methods, and newer class-file metadata such as nestmates and sealed classes.

This is support for Java class files and compiler patterns through Java 17. It does **not** mean TotalCross implements the complete Java SE 17 runtime or standard library. Deployed applications can call only the Java APIs in the TotalCross device model. The SDK validates `java.*` and `javax.*` method and constructor references against that model during deployment, so unsupported host-JDK calls can be caught earlier.

`CONSTANT_Dynamic` structures can be read, but loading a dynamic constant through `ldc` is still unsupported. TCIR, JIT, and AOT work remains experimental and disabled by default; the production compatibility path continues to use TCZ and the legacy interpreter.

## Logical coordinates are the default

`MainWindow` now lays out controls in logical coordinates by default. The rendering surface applies its own content and font scales, keeping layout, drawing, clipping, transforms, hit testing, and input mapping aligned across densities and off-screen images.

Recompile with 7.3.0 to adopt the new behavior. Review code that manually multiplies positions, dimensions, or image sizes by screen density. If an application depends on its earlier pixel-based root layout, set `LayoutUnit.PIXEL` on the root `MainWindow`; child containers can inherit that setting. `UnitsConverter.toPixels()` remains for compatibility, but no longer applies the old global-density conversion. The separate deployed `Image4D` implementation is removed in favor of the unified `Image` model.

## Images load and render more deliberately

The image pipeline can keep encoded PNG or JPEG data until pixels are needed, defer compatible transformations, retain native Skia backing, and reuse bounded destination-scale rasters. This avoids some eager full-size intermediate images. Persistent UI image ownership is indexed by weak identity and per-image counts, and detaching a container subtree releases its owners.

Eligible immutable images can use compact backing formats. In a documented 8×6 fixture, backing storage measured 192 bytes for RGBA8888, 96 bytes for RGB565 or ARGB4444, and 48 bytes for GRAY8. These are fixture backing sizes, not whole-process memory measurements.

Preparation is available through `ScrollContainer.prepareForDisplay(Runnable callback)`, but remains explicit: ordinary scrolling does not start background preparation automatically, and multi-frame PNG decoding remains synchronous.

### What the measurements show

On a macOS ARM64 test rendering a 540×960 logical surface at 1080×1920 (scale 2), a warm `paintTree` measured 5.509 ms, with 18 final-raster cache hits and no misses. In repeated scrolling, the warm forward and reverse p50 intervals were about 16.3 ms. No interval exceeded 100 ms across 9,720 measured frames. These figures describe that workload and machine; they are not a cross-platform guarantee.

Separately, a 2500×1095 JPEG on an i.MX6ULL board loaded about 50% faster at full size after moving the decoder path to libjpeg-turbo. `Image.getJpegBestFit()` at roughly 1250×548 was about 20% faster in that same focused test. Windows passed build and integration validation, but did not receive an equivalent dedicated performance benchmark for this release.

## Desktop and mobile updates

### Platform baselines at a glance

The release candidate's package matrix covered Linux x86_64, Linux ARM32, Linux ARM64, macOS ARM64, Windows, Android, and iOS. The table separates that validation coverage from configured minimums; it does not infer an unlisted Linux distribution or device minimum.

| Platform | 7.3.0 baseline |
| --- | --- |
| Linux | x86_64, ARM32, and ARM64 were included in the release candidate package matrix. |
| Windows | SDL2 + Skia is the default desktop path; the native/legacy fallback and WinCE path remain. |
| macOS | Native deployment is supported; the package candidate was validated on macOS ARM64. |
| Android | Minimum API 24; target API 36 / Android 16. |
| iOS | Deployment target remains iOS 13; Xcode 27.1 App Store uploads support target iOS 15 and later. iOS 13/14 app runtime compatibility is not established by this candidate. |

### Windows and macOS

Windows desktop now uses SDL2 windowing with Skia software-raster presentation by default. The native/legacy fallback remains available, and WinCE stays on its legacy path. The normal Skia path loads TrueType fonts directly. Windows also enables compact image storage, target-color conversion, physical variant caching, and a semaphore-backed preparation worker by default; automatic preparation and scroll-raster reuse remain off. The MSVC runtime is statically linked, so generated apps no longer need a neighboring `vcruntime140.dll`.

`tc.Deploy` can produce native macOS application output, including the Launcher and native VM. The shipped SDL dependencies are managed with the repository rather than requiring Homebrew SDL on the build host.

### Android

The minimum Android API level rises from 23 to **24**. Apps target **API 36 / Android 16**, matching Google Play's target requirement for new apps and updates since August 31, 2026. The build uses Gradle 8.11.1, Android Gradle Plugin 8.10.0, and Google Play Services Location 21.4.0. See [Google Play's target API requirements](https://support.google.com/googleplay/android-developer/answer/11926878).

Sensitive optional permissions are no longer added broadly to every generated app. Declare additional permissions with `/android_permission <fully.qualified.permission>` when an application needs them. Camera and gallery flows use content URIs, speech and package-install permissions are requested when used, and Android 14 partial-media grants are handled. Apps that request restricted permissions remain responsible for meeting Google Play declaration and eligibility policies.

The release also updates system Back handling, Bluetooth operation timeouts, offline Android deployment-tool preparation, and multi-DEX rewriting. `Vm.exec("viewer", ...)` can hand supported local documents such as DOCX, XLSX, CSV, PPTX, and PDF files to installed Android apps.

### iOS

The existing `Sound.toText(String)` API now uses Apple's Speech framework and AVAudioEngine on iOS, with microphone and speech-recognition purpose strings in generated app templates.

The configured deployment target remains iOS 13. The SDK package was built with Xcode 27.1, whose supported App Store Connect deployment-target range starts at iOS 15. That package build does not establish runtime compatibility on iOS 13 or 14; those versions were not validated by the candidate checks. Apple also requires uploads beginning in April 2027 to use the iOS 27 SDK or later and target iOS 15 or later. Check [Apple's submission requirements](https://developer.apple.com/app-store/submitting/) and [Xcode deployment-target table](https://developer.apple.com/xcode/system-requirements/) for each application.

## Runtime and deployment improvements

The deployed runtime now provides separate `System.out` and `System.err` streams and a monotonic `System.nanoTime()`. A native-backed, non-fair subset of `java.util.concurrent.Semaphore` covers common single-permit operations; timed acquisition, multi-permit operations, and fairness APIs are outside this compatibility surface.

Applications can declare typed runtime rules with `@RuntimeConfiguration`, `@RuntimeRule`, and `@RuntimeWhen`. Optional `RuntimeDiagnostics` snapshots report counters, timers, and gauges; their storage and native bridge are compiled out by default. A standalone `java -jar totalcross-sdk.jar` simulator launch is restored, while `totalcross-api.jar` remains intentionally narrower.

The device base library is split into modules including `tc.base.lang`, `tc.base.util`, and `tc.base.misc`. If custom tooling assumes a monolithic `TCBase.tcz`, update it for the split. Packaging now validates source provenance and compatibility identities across SDK artifacts, and native bridge metadata is generated from deployed Java declarations.

## Migration checklist

Before moving an application from 7.2.2:

1. Recompile with 7.3.0 and check Java API validation errors against the deployed device API model.
2. Review density math and switch to `LayoutUnit.PIXEL` on the root window if the app must retain pixel-based layout.
3. Update Android support expectations: API 23 devices are no longer supported, the minimum is API 24, and the target is API 36.
4. Declare only the Android permissions the app uses, then confirm any restricted permission against current Play policies.
5. Check custom tools and packaging that refer to `TCBase.tcz` or `Image4D`.
6. Verify the iOS runtime and App Store submission range separately; a configured iOS 13 target does not mean the 7.3.0 package validated iOS 13 and 14 apps.

The converter also fixes float parameter slot mapping, so the old workaround that placed a `float` parameter last is no longer needed. Android multi-DEX rewriting now processes each DEX entry independently.

## Known limitations

- A valid indexed PNG with palette transparency is still rejected by `Image(File)`; the cause has not been identified.
- Loading `CONSTANT_Dynamic` through `ldc` remains unsupported.
- The loaded-class table synchronization fix addresses one confirmed table-lifetime race only. It does not resolve the separate GC, worker-shutdown, or context-lifetime investigations tracked in [issue #432](https://github.com/TotalCross/totalcross/issues/432); field and array issue [#465](https://github.com/TotalCross/totalcross/issues/465) also remains open.
- TCIR, JIT, and AOT are research paths and do not change production execution or support claims.

## Get TotalCross 7.3.0

The following version-specific links must be checked after the SDK release is published:

- [Download the SDK package](https://github.com/TotalCross/totalcross/releases/tag/v7.3.0)
- [7.3.0 release notes](https://github.com/TotalCross/totalcross/blob/master/docs/releases/7.3.0.md)
- [7.3.0 Javadoc](https://javadoc.io/doc/com.totalcross/totalcross-sdk/7.3.0)
- [Get started with TotalCross](https://totalcross.com/get-started/)

For Maven projects, use the 7.3.0 coordinate after its repository publication:

```xml
<dependency>
  <groupId>com.totalcross</groupId>
  <artifactId>totalcross-sdk</artifactId>
  <version>7.3.0</version>
</dependency>
```
