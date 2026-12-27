# Knote Preview data handling

Knote runs on your computer. Local playback does not require a Knote account. The preview keeps its own application data directory. Preview builds may reuse data from previous preview builds.

## Local data

Library entries can include file paths, metadata, artwork, playback history, playlists and favourites. The app also saves preferences, queue state, caches, and diagnostic logs. These files can identify songs, folders or accounts. Review logs before sharing them. Removing a library entry and deleting its source file are separate operations.

## Connections

- Home recommendations, search, artwork, online lyrics and playback can contact music and metadata services even in guest mode. Requests can include a device identifier, anonymous cookies, search terms or track details. Signed-in features use the selected service's session and can modify favourites on that account.
- On macOS, opening the original lyrics does not start AI analysis. Requesting analysis sends lyrics and related analysis context to the configured provider. The app stores results locally for reuse. Testing a connection also contacts the provider. Provider policies and billing apply.
- Optional integrations such as Last.fm and Discord can share listening activity when enabled.

## Credentials

The preview uses Electron's system-backed secure storage for newly saved provider keys and authenticated NetEase cookies. Anonymous device information, profile summaries and caches can be stored in readable form. Older builds may have saved unencrypted credentials. Protect the application data directory and backups. Sign out to remove the local NetEase session and revoke exposed tokens at their issuer.
