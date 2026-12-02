"""Liga a assinatura de release no projeto Android gerado pelo `flutter create`.

A chave vem de variáveis de ambiente (CAIS_KEYSTORE, CAIS_STORE_PASSWORD,
CAIS_KEY_ALIAS, CAIS_KEY_PASSWORD), preenchidas pelos Secrets do GitHub.
Sem elas, o build continua assinando com a chave de debug.
"""
import pathlib, re, sys

app = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "android/app")
kts = app / "build.gradle.kts"
groovy = app / "build.gradle"

if kts.exists():
    f = kts
    s = f.read_text()
    if "caisKeystore" in s:
        sys.exit(0)
    # No Kotlin DSL nada pode vir antes do bloco plugins {}, então a variável entra logo antes de android {.
    s, n0 = re.subn(r"^android \{", 'val caisKeystore: String? = System.getenv("CAIS_KEYSTORE")\n\nandroid {', s, count=1, flags=re.M)
    if not n0:
        sys.exit("Não achei o bloco android { em " + str(f))
    block = '''    signingConfigs {
        if (caisKeystore != null) {
            create("release") {
                storeFile = file(caisKeystore!!)
                storePassword = System.getenv("CAIS_STORE_PASSWORD")
                keyAlias = System.getenv("CAIS_KEY_ALIAS")
                keyPassword = System.getenv("CAIS_KEY_PASSWORD")
            }
        }
    }

    buildTypes {'''
    s, n1 = re.subn(r"    buildTypes \{", block, s, count=1)
    s, n2 = re.subn(r'signingConfig = signingConfigs\.getByName\("debug"\)',
                    'signingConfig = if (caisKeystore != null) signingConfigs.getByName("release") else signingConfigs.getByName("debug")', s, count=1)
elif groovy.exists():
    f = groovy
    s = f.read_text()
    if "caisKeystore" in s:
        sys.exit(0)
    s, n0 = re.subn(r"^android \{", 'def caisKeystore = System.getenv("CAIS_KEYSTORE")\n\nandroid {', s, count=1, flags=re.M)
    if not n0:
        sys.exit("Não achei o bloco android { em " + str(f))
    block = '''    signingConfigs {
        if (caisKeystore) {
            release {
                storeFile file(caisKeystore)
                storePassword System.getenv("CAIS_STORE_PASSWORD")
                keyAlias System.getenv("CAIS_KEY_ALIAS")
                keyPassword System.getenv("CAIS_KEY_PASSWORD")
            }
        }
    }

    buildTypes {'''
    s, n1 = re.subn(r"    buildTypes \{", block, s, count=1)
    s, n2 = re.subn(r"signingConfig\s*=?\s*signingConfigs\.debug",
                    "signingConfig = caisKeystore ? signingConfigs.release : signingConfigs.debug", s, count=1)
else:
    sys.exit("Não achei o build.gradle em " + str(app))

# A câmera do leitor de QR code (mobile_scanner) pede Android 7 ou mais novo.
s = re.sub(r"minSdk\s*=\s*flutter\.minSdkVersion", "minSdk = 24", s)
s = re.sub(r"minSdkVersion\s+flutter\.minSdkVersion", "minSdkVersion 24", s)
if not (n1 and n2):
    sys.exit("O modelo do flutter create mudou: não consegui ligar a assinatura em " + str(f))
f.write_text(s)
print("Assinatura de release ligada em", f)

# O lint de release (lintVital) trava dentro de alguns plugins (por exemplo google_sign_in_android)
# e derruba o build. Ele só faz verificações extras, então fica desligado.
root = next((p for p in (app.parent / "build.gradle.kts", app.parent / "build.gradle") if p.exists()), None)
if root is None:
    sys.exit("Não achei o build.gradle da raiz em " + str(app.parent))
r = root.read_text()
if "lintVital" not in r:
    r += """

subprojects {
    tasks.matching { it.name.startsWith("lintVital") }.configureEach { enabled = false }
}
"""
    root.write_text(r)
    print("Lint de release desligado em", root)
