---
# SPDX-FileCopyrightText: 2026 Amalgam Solucoes em TI Ltda.
# SPDX-License-Identifier: CC-BY-4.0

title: "Introducing TotalCross 7.3.0: A Modernized Cross-Platform Development Experience"
description: TotalCross 7.3.0 brings familiar Java tooling, logical UI coordinates, and a more consistent path to building cross-platform applications.
subtitle: A simpler developer workflow for building embedded, mobile, and desktop applications with Java.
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
  hashnode: false
  substack: false
  linkedin: false
---

Building for embedded devices, phones, and desktops often means keeping several toolchains and interface rules in sync. TotalCross 7.3.0 brings a more consistent development experience to that work, with updated Java compiler support, a density-independent layout model, and refreshed desktop and mobile deployment paths.

This announcement is for developers evaluating TotalCross and teams maintaining existing applications. The SDK release can ship on its own. The broader launch described here will follow the separate plugin releases and compatibility checks, so every tool and marketplace link can be named accurately.

## Work with familiar Java tooling

TotalCross 7.3.0 accepts Java class files and common compiler output through Java 17, including Java 8 lambdas and method references. That lets teams use more recent Java compilers in their build workflow while targeting the TotalCross runtime.

Class-file support does not mean that TotalCross provides the complete Java SE 17 runtime or standard library. Deployed applications can use only the Java APIs in the TotalCross device model. The SDK validates referenced `java.*` and `javax.*` methods and constructors against that model during deployment.

## Lay out the interface in logical units

`MainWindow` now uses logical coordinates by default. Layout code can describe the same positions and sizes across display densities while the rendering surface applies the appropriate content and font scales. Drawing, hit testing, and input mapping follow that coordinate model as well.

For many projects, this reduces density-specific calculations in everyday UI code. When upgrading an application that depends on the earlier pixel-based root layout, set `LayoutUnit.PIXEL` on the root `MainWindow` and review any manual density conversions.

## Keep one project moving across platforms

The 7.3.0 release candidate package matrix covered Linux x86_64, ARM32, and ARM64, Windows, macOS ARM64, Android, and iOS. Windows uses the SDL2 and Skia desktop path by default, while native macOS application output is supported. Android 7.3.0 requires API 24 or later.

The configured iOS deployment target remains iOS 13, but the release candidate did not establish runtime compatibility on iOS 13 or 14. Confirm the tested runtime and App Store submission range for each application before shipping an iOS build.

The release also updates the image loading and rendering path, Android build tooling, and iOS speech-recognition support. These changes are intended to make routine development and deployment more consistent; they do not turn experimental TCIR, JIT, or AOT work into production features.

## Bring the development tools into the same workflow

The later ecosystem launch will present TotalCross 7.3.0 with the plugins that have actually been released and whose compatibility has been confirmed. That section remains deliberately held until the plugin owners provide approved names, supported IDE or host versions, verified capabilities, installation instructions, marketplace pages, and real screenshots or demonstrations.

<!-- PLUGIN_LAUNCH_HOLD: keep this marker until plugin releases and compatibility are verified, all required assets and links are available, and the launch owner approves the copy. -->

> **Campaign hold:** Plugin details will be added after publication and compatibility checks. Do not publish this article or prepare external drafts while this marker remains.

When the hold is cleared, this section should explain how the released tools fit into a developer's actual setup: where to install each plugin, which TotalCross and IDE versions it supports, and which task it helps with. Include only details confirmed by the plugin's release notes and documentation.

## A short upgrade checklist

If you already maintain a TotalCross application, start with these checks:

1. Recompile with 7.3.0 and resolve Java API validation errors against the deployed device API model.
2. Review density math. Set `LayoutUnit.PIXEL` on the root window if the application needs its earlier pixel-based layout.
3. Update Android device expectations: the minimum API level is now 24.
4. Review custom packaging that refers to the removed deployed `Image4D` implementation or the former monolithic `TCBase.tcz` library.
5. Confirm the supported runtime and submission range for each iOS application.

The [7.3.0 release notes](https://github.com/TotalCross/totalcross/blob/master/docs/releases/7.3.0.md) contain the detailed change list and limitations. This article focuses on what the release means for a developer's workflow.

## Get started

After the technical release is published, use the approved SDK package or Maven coordinate:

```xml
<dependency>
  <groupId>com.totalcross</groupId>
  <artifactId>totalcross-sdk</artifactId>
  <version>7.3.0</version>
</dependency>
```

Before publishing this announcement, confirm the [GitHub release](https://github.com/TotalCross/totalcross/releases/tag/v7.3.0), Maven Central availability, [versioned Javadoc](https://javadoc.io/doc/com.totalcross/totalcross-sdk/7.3.0), release notes, and the current [getting-started guide](https://totalcross.com/get-started/). The campaign checklist keeps these technical-release links separate from the later plugin and channel approvals.
