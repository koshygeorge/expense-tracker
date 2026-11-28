package com.moneypulse.app.blockstore

import com.facebook.react.bridge.*
import com.google.android.gms.auth.blockstore.Blockstore
import com.google.android.gms.auth.blockstore.RetrieveBytesRequest
import com.google.android.gms.auth.blockstore.StoreBytesData
import com.google.android.gms.auth.blockstore.DeleteBytesRequest

/**
 * Bridges Google Block Store to JS as NativeModules.MPBlockStore.
 * Data is end-to-end encrypted by Google with the user's device screen lock and is restored
 * during new-device setup on the same Google account. Free; no server needed.
 * Copy into android/app/src/main/java/com/moneypulse/app/blockstore/ after `expo prebuild`
 * and register MPBlockStorePackage in MainApplication.kt.
 * Gradle: implementation("com.google.android.gms:play-services-auth-blockstore:16.4.0")
 */
class MPBlockStoreModule(ctx: ReactApplicationContext) : ReactContextBaseJavaModule(ctx) {
  private val client = Blockstore.getClient(ctx)
  private val keyName = "mp.dataKey"

  override fun getName() = "MPBlockStore"

  @ReactMethod fun isAvailable(p: Promise) {
    client.isEndToEndEncryptionAvailable
      .addOnSuccessListener { p.resolve(it) }.addOnFailureListener { p.resolve(false) }
  }

  @ReactMethod fun store(keyB64: String, p: Promise) {
    val data = StoreBytesData.Builder()
      .setBytes(keyB64.toByteArray(Charsets.UTF_8))
      .setKey(keyName)
      .setShouldBackupToCloud(true)
      .build()
    client.storeBytes(data).addOnSuccessListener { p.resolve(null) }.addOnFailureListener { p.reject("E_STORE", it) }
  }

  @ReactMethod fun retrieve(p: Promise) {
    val req = RetrieveBytesRequest.Builder().setKeys(listOf(keyName)).build()
    client.retrieveBytes(req)
      .addOnSuccessListener { r -> p.resolve(r.blockstoreDataMap[keyName]?.bytes?.toString(Charsets.UTF_8)) }
      .addOnFailureListener { p.resolve(null) }
  }

  @ReactMethod fun clear(p: Promise) {
    client.deleteBytes(DeleteBytesRequest.Builder().setKeys(listOf(keyName)).build())
      .addOnSuccessListener { p.resolve(null) }.addOnFailureListener { p.resolve(null) }
  }
}

class MPBlockStorePackage : com.facebook.react.ReactPackage {
  override fun createNativeModules(c: ReactApplicationContext) = listOf(MPBlockStoreModule(c))
  override fun createViewManagers(c: ReactApplicationContext) = emptyList<com.facebook.react.uimanager.ViewManager<*, *>>()
}
