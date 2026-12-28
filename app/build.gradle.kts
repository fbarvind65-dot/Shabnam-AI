plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.shabnam.ai"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.shabnam.ai.next"
        minSdk = 26
        targetSdk = 35
        versionCode = 2
        versionName = "1.1"
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

kotlin {
    compilerOptions {
        jvmTarget = org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17
    }
}

dependencies {
    // On-device language model runtime; model weights are downloaded separately.
    implementation("com.google.ai.edge.litertlm:litertlm-android:0.16.1")
}
