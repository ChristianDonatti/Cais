# Cais para Android

Mostra os mesmos links, notas, tarefas e copiados do app do Windows. A sincronização passa pela pasta **Links Uteis Sync** do seu Google Drive.

- **Salvar um link de qualquer app:** toque em Compartilhar e escolha **Cais**. O app lê o site para preencher o nome e a descrição. Se você não escolher uma coleção, o PC organiza o link com a IA na próxima sincronização.
- **Links:** toque para abrir. Segure o dedo para editar, copiar ou apagar.
- **Notas, tarefas e copiados:** são os mesmos do notch do PC. Os lembretes de tarefas tocam nos PCs.

## Instalar

Baixe `Cais-X.Y.Z.apk` no celular, na [página de versões](https://github.com/ChristianDonatti/cais/releases/latest), e abra o arquivo. O Android pede para permitir a instalação pelo navegador na primeira vez. Quando sair versão nova, o app avisa com um botão para baixar.

O APK é gerado pelo GitHub Actions (`.github/workflows/release.yml`), assinado sempre com a mesma chave. Por isso dá para instalar uma versão por cima da outra sem perder nada.

## Liberar o login do Google (uma vez só)

O Google só deixa o app entrar na sua conta se souber qual chave assina o app.

1. Entre em https://console.cloud.google.com e crie um projeto chamado **Cais**.
2. Em **APIs e serviços > Biblioteca**, procure **Google Drive API** e clique em **Ativar**.
3. Abra **Google Auth Platform** (ou "Tela de consentimento OAuth"):
   - **Branding:** nome do app "Cais" e o seu e-mail.
   - **Público-alvo:** tipo **Externo**. Em **Usuários de teste**, adicione o seu e-mail do Google.
   - **Acesso a dados:** adicione o escopo `https://www.googleapis.com/auth/drive`.
4. Em **Clientes**, clique em **Criar cliente**:
   - Tipo: **Android**
   - Nome do pacote: `com.christian.cais`
   - SHA-1: `56:D2:76:82:CF:62:F2:3C:07:AC:71:9A:7B:57:94:36:2B:0B:8E:43`
5. Espere uns 5 minutos para o Google aplicar.

O app precisa do acesso completo ao Drive (e não só aos arquivos que ele mesmo criou) porque a pasta de sincronização é criada pelo PC.

## Rodar pelo código (opcional)

Com o Flutter instalado, nesta pasta:

```
flutter create --org com.christian --project-name cais --platforms android .
flutter run
```

O `flutter create` só cria os arquivos que faltam. Builds locais usam a chave de debug, então o login do Google só funciona neles se você também cadastrar o SHA-1 de debug (`cd android` e `.\gradlew signingReport`).

## Primeiro uso

1. Abra o app e toque em **Entrar**.
2. Escolha sua conta. O Google avisa que o app não foi verificado, porque ele é só seu. Toque em **Continuar** e permita o acesso ao Drive.
3. Os links do PC aparecem depois da primeira sincronização.

## Problemas comuns

- **"Erro 10 do Google"**: o SHA-1 ou o nome do pacote no Google Cloud não batem com o app. Confira a seção "Liberar o login do Google".
- **Pede para entrar de novo toda semana**: isso acontece enquanto o app está em "modo de teste" no Google Cloud. Em **Público-alvo**, clique em **Publicar app**. Não precisa mandar para verificação. O aviso de app não verificado continua aparecendo para você, mas o login passa a durar.
- **O build falhou no GitHub**: abra a aba Actions do repositório e veja o passo que ficou vermelho.

## Estrutura

- `lib/sync.dart`: junta as mudanças entre aparelhos, igual ao app do Windows
- `lib/drive.dart`: login do Google e leitura e gravação no Drive
- `lib/state.dart`: dados do app e sincronização
- `lib/pageinfo.dart`: lê título e descrição dos sites
- `lib/screens/`: as telas
- `lib/update.dart`: confere no GitHub se saiu versão nova
- `android/app/src/main/kotlin/.../MainActivity.kt`: recebe os links do Compartilhar
