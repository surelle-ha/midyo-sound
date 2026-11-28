package expo.modules.midyoaudio

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.util.Base64
import java.io.ByteArrayOutputStream

internal fun mediaAppIcon(context: Context, packageName: String): String? = runCatching {
  val drawable = context.packageManager.getApplicationIcon(packageName)
  val bitmap = Bitmap.createBitmap(96, 96, Bitmap.Config.ARGB_8888)
  drawable.setBounds(0, 0, bitmap.width, bitmap.height)
  drawable.draw(Canvas(bitmap))
  val stream = ByteArrayOutputStream()
  if (!bitmap.compress(Bitmap.CompressFormat.PNG, 100, stream)) return null
  "data:image/png;base64," + Base64.encodeToString(stream.toByteArray(), Base64.NO_WRAP)
}.getOrNull()
