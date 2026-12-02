<p align="center"><img src="docs/icone.png" width="112" alt="Ícone do Cais"></p>

<h1 align="center">Cais</h1>

<p align="center">Links, notas, tarefas, mídia e atalhos num notch no topo da tela do Windows, com app para Android e sincronização pelo GitHub.</p>

<p align="center"><a href="https://github.com/ChristianDonatti/cais/releases/latest"><b>Baixar a versão mais nova</b></a></p>

## O que tem

- **Notch no Windows**, inspirado no Nusa: passe o mouse na pílula e abra links, notas, mídia, copiados, prateleira de arquivos, tarefas e Pomodoro. Fica em 6 posições e some sozinho em tela cheia.
- **Gerenciador de links** com coleções, tags, favoritos, projetos do GitHub e IA (Gemini) que lê o site e organiza sozinha.
- **Notas adesivas** soltas na área de trabalho.
- **Controle de mídia** do que estiver tocando no PC.
- **App Android**: salve links pelo Compartilhar de qualquer app e veja tudo que está no PC.
- **Sincronização** entre PCs e celular por um gist secreto da sua conta do GitHub, com os dados criptografados. O celular conecta lendo um QR code do PC.

## Baixar

| Aparelho | Arquivo | Atualização |
|---|---|---|
| Windows | `Cais-Setup-X.Y.Z.exe` | automática |
| Windows sem instalar | `Cais-X.Y.Z-portatil.exe` | avisa e você baixa |
| Android | `Cais-X.Y.Z.apk` | avisa e você baixa |

O Windows pode mostrar "O Windows protegeu o computador" porque o instalador não tem assinatura paga. Clique em **Mais informações** e depois em **Executar assim mesmo**.

## Estrutura

- [`windows/`](windows): app do Windows (Electron). Veja o [README](windows/README.md).
- [`android/`](android): app do Android (Flutter). Veja o [LEIA-ME](android/LEIA-ME.md).
- [`.github/workflows/release.yml`](.github/workflows/release.yml): gera o instalador e o APK e publica a versão.

## Lançar uma versão nova

1. Faça as mudanças.
2. Troque o número no arquivo [`VERSION`](VERSION), por exemplo de `1.6.0` para `1.6.1`, e envie para o `main`. Dá para editar direto no site do GitHub (ícone de lápis).
3. O GitHub Actions gera tudo em uns 10 minutos e publica a Release `v1.6.1`. Os PCs com o Cais instalado baixam a versão sozinhos, e o celular avisa.

Também funciona criando uma tag `v1.6.1`. Não precisa editar o `package.json` nem o `pubspec.yaml`: o número vem do `VERSION` (ou da tag).

### Secrets necessários

Em **Settings > Secrets and variables > Actions**:

- `ANDROID_KEYSTORE_BASE64`: a chave de assinatura do Android em base64
- `ANDROID_KEYSTORE_PASSWORD`: a senha dessa chave

Guarde uma cópia da chave fora do GitHub. Sem ela, uma versão nova do APK não instala por cima da antiga.
