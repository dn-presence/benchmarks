plugins {
  id("com.android.application")
  id("org.jetbrains.kotlin.android")
  id("com.margelo.nitroui")
}

android {
  namespace = "dev.whiskerrs.shopbench.nitroui"
  compileSdk = 36
  ndkVersion = "29.0.14206865"
  defaultConfig {
    applicationId = "dev.whiskerrs.shopbench.nitroui"
    minSdk = 26
    targetSdk = 36
    versionCode = 1
    versionName = "1.0"
    // Endpoint override: ./gradlew assembleRelease -PSHOP_API_URL=http://192.168.1.20:8787/api
    // (or the SHOP_API_URL environment variable). Empty means the default mock.shop endpoint.
    val shopApiUrl = (project.findProperty("SHOP_API_URL") as String?) ?: System.getenv("SHOP_API_URL") ?: ""
    resValue("string", "shop_api_url", shopApiUrl)
  }
  signingConfigs {
    getByName("debug") {
      storeFile = file("debug.keystore")
      storePassword = "android"
      keyAlias = "androiddebugkey"
      keyPassword = "android"
    }
  }
  buildTypes {
    getByName("debug") {
      signingConfig = signingConfigs.getByName("debug")
    }
    getByName("release") {
      isMinifyEnabled = true
      isShrinkResources = true
      proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
      // Caution! In production, you need to generate your own keystore file.
      // See https://developer.android.com/studio/publish/app-signing.
      signingConfig = signingConfigs.getByName("debug")
    }
  }
}

dependencies {
  val runtime = project(":runtime")
  implementation(runtime)
}
