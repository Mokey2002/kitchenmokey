# Mokeys Restaurant for iOS

The Xcode project runs the same game on iPhone and iPad with iOS 16 or later. It packages the web and 3D assets at build time. Restaurant progress stays on the device, and the game is playable offline.

The game offers English, Simplified Chinese, Hindi, Spanish, Arabic, French, and Brazilian Portuguese. It starts in the iOS app language when supported, and players can choose a different game language in the game. Native startup messages follow the iOS app language.

## Run in Xcode

1. Keep the `ios` folder with the rest of the project and open `ios/MokeysRestaurant.xcodeproj` in Xcode 16 or later.
2. Select the **MokeysRestaurant** scheme and an iPhone or iPad simulator, then press **Run**.
3. For a physical device, select your Apple development team and set a bundle identifier you control under **Signing & Capabilities**.

The shared scheme runs with the Debug configuration in Xcode. Debug uses Google's sample banner and rewarded ad units for testing. The game remains playable offline.

## Build and upload with Codemagic

Run the **Mokeys Restaurant iOS** workflow defined in the root `codemagic.yaml`. In the same Codemagic team, use the **Flip Streets Signing** App Store Connect integration and an Apple Distribution certificate with a matching App Store provisioning profile for `com.mokey2002.mokeyskitchen`.

The workflow archives the shared `MokeysRestaurant` scheme in Release and uploads the signed IPA to App Store Connect. Submit the tested build for App Review from App Store Connect.

The app hosts the game files bundled in the IPA on the device at `127.0.0.1` so it can start offline. The App Transport Security exception is scoped to that loopback address. If the game shows a launch error, the line below the message identifies the failing stage and error code.

Use the public [Marketing URL](https://mokeys-restaurant.divineechidna6.chatgpt.site/), [Privacy Policy URL](https://mokeys-restaurant.divineechidna6.chatgpt.site/privacy/), and [Support URL](https://mokeys-restaurant.divineechidna6.chatgpt.site/support/) in App Store Connect. The developer website also serves [app-ads.txt](https://mokeys-restaurant.divineechidna6.chatgpt.site/app-ads.txt) for AdMob verification.

## AdMob placements

The Xcode target includes the Google Mobile Ads and User Messaging Platform Swift packages. The Release configuration reads the Mokeys Restaurant app ID and ad unit IDs from `MokeysRestaurant/Settings.xcconfig`. Codemagic can archive the shared `MokeysRestaurant` scheme with those settings.

| AdMob unit | Format | Placement |
| --- | --- | --- |
| `mokey1` | Rewarded | Optional double tips and prep cook |
| `mokey2` | Adaptive banner | Between shifts |

Use a registered AdMob test device to verify both formats in a Release or TestFlight build. If a build needs different Release IDs, put the overrides in the ignored `MokeysRestaurant/Local.xcconfig` file.

The app requests non-personalized ads and uses Google's User Messaging Platform for consent and privacy choices. The banner has its own space below the game between shifts. The app grants optional rewards after the SDK reports completion. [AdMob iOS setup](https://developers.google.com/admob/ios/quick-start) · [Banner ads](https://developers.google.com/admob/ios/banner) · [Rewarded ads](https://developers.google.com/admob/ios/rewarded) · [Privacy](https://developers.google.com/admob/ios/privacy)
