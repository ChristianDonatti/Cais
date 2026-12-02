# Cais para Android

Mostra os mesmos links, notas, tarefas e copiados do app do Windows. A sincronização passa pelo seu GitHub, com os dados criptografados. Não precisa de login: o celular conecta lendo um QR code do PC.

- **Salvar um link de qualquer app:** toque em Compartilhar e escolha **Cais**. O app lê o site para preencher o nome e a descrição. Se você não escolher uma coleção, o PC organiza o link com a IA na próxima sincronização.
- **Links:** toque para abrir. Segure o dedo para editar, copiar ou apagar.
- **Notas, tarefas e copiados:** são os mesmos do notch do PC. Os lembretes de tarefas tocam nos PCs.

## Instalar

Baixe `Cais-X.Y.Z.apk` no celular, na [página de versões](https://github.com/ChristianDonatti/cais/releases/latest), e abra o arquivo. O Android pede para permitir a instalação pelo navegador na primeira vez. Quando sair versão nova, o app avisa com um botão para baixar.

O APK é gerado pelo GitHub Actions (`.github/workflows/release.yml`), assinado sempre com a mesma chave. Por isso dá para instalar uma versão por cima da outra sem perder nada.

## Rodar pelo código (opcional)

Com o Flutter instalado, nesta pasta:

```
flutter create --org com.christian --project-name cais --platforms android .
flutter run
```

O `flutter create` só cria os arquivos que faltam.

## Primeiro uso

1. No PC, abra **Configurações > Sincronização** e clique em **Conectar outro aparelho**. Se o PC ainda não estiver sincronizando, clique antes em **Entrar com o GitHub**.
2. No celular, abra o Cais, toque no ícone de nuvem e em **Ler QR code do PC**. Permita a câmera.
3. Os links do PC aparecem em alguns segundos.

Sem câmera? No PC, clique em **Copiar código**, mande para o celular e use **Colar código**.

## Problemas comuns

- **"Esse código não vale mais"**: o acesso foi revogado no GitHub. Desconecte o PC, entre com o GitHub de novo e gere outro QR code.
- **O build falhou no GitHub**: abra a aba Actions do repositório e veja o passo que ficou vermelho.

## Estrutura

- `lib/sync.dart`: junta as mudanças entre aparelhos, igual ao app do Windows
- `lib/gh.dart`: leitura e gravação no gist, criptografia e código de pareamento
- `lib/screens/scan.dart`: leitor do QR code
- `lib/state.dart`: dados do app e sincronização
- `lib/pageinfo.dart`: lê título e descrição dos sites
- `lib/screens/`: as telas
- `lib/update.dart`: confere no GitHub se saiu versão nova
- `android/app/src/main/kotlin/.../MainActivity.kt`: recebe os links do Compartilhar
