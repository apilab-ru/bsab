# Functionality

Product behavior of the applications.

## Maps list

### Purpose

The `maps-api` server gives a page of maps and the number of maps that match a filter. The `web` application shows the page and the number.

### Requirements

| ID     | Requirement                                                                                                                           |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| MAPS-1 | `GET /maps/list` returns `list`, `offset` and `limit`. It does not count the matching maps.                                           |
| MAPS-2 | `GET /maps/count` accepts the filter parameters of `GET /maps/list`. It ignores `limit`, `offset`, `orderField` and `orderDirection`. |
| MAPS-3 | `GET /maps/count` returns `{ "total": number }`. The total uses the same filter rules as `GET /maps/list`.                            |
| MAPS-4 | The server keeps each total in memory for 5 minutes. The cache key is the filter values and the user data that the filter uses.       |
| MAPS-5 | The server keeps a maximum of 500 totals. When the cache is full, the server removes the oldest total.                                |
| MAPS-6 | When two requests ask for the same total at the same time, the server sends one database query.                                       |
| MAPS-7 | When the count query fails, the server does not keep the failed result.                                                               |
| MAPS-8 | The `web` application requests the total only when the filter values or the user change. Pagination does not request it.              |
| MAPS-9 | The `web` application shows the list before the total is available. The maps toolbar hides the total until it is available.           |

### Verification

- Send `GET /maps/list`. Make sure that the response has no `total` field.
- Send `GET /maps/count` two times with the same filter. Make sure that the second response comes from the cache.
- Open the `web` application. Scroll the list. Make sure that the browser does not send a new `GET /maps/count` request.

## Users

### Purpose

The `maps-api` server creates accounts and logs users in.

### Requirements

| ID     | Requirement                                                                                                                             |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| USER-1 | `POST /users/login` and `POST /users/registration` return only `id`, `name`, `email` and `token`. They do not return the password hash. |
| USER-2 | `POST /users/registration` saves only `name`, `email` and `password` from the request. It ignores other fields.                         |

### Verification

- Run `npx nx test maps-api`.

## Parser access

### Purpose

Administrators use the `maps-api` parser routes to run and monitor imports.

### Requirements

| ID       | Requirement                                                                                                                    |
| -------- | ------------------------------------------------------------------------------------------------------------------------------ |
| PARSER-1 | All `/parser/` routes require a valid bearer token for an administrator.                                                       |
| PARSER-2 | `ADMIN_USER_IDS` lists administrator user IDs. Use commas to separate the IDs.                                                 |
| PARSER-3 | If `ADMIN_USER_IDS` is empty or absent, no user has administrator access to the parser.                                        |
| PARSER-4 | The server returns `401` if authentication fails. It returns `403` for an authenticated user whose ID is absent from the list. |

### Verification

- Send a request to a parser route without a token. Make sure that the response is `401`.
- Send a request with the token of a user whose ID is absent from the list. Make sure that the response is `403`.
- Send `GET /parser/info` with the token of a listed user. Make sure that the response is `200`.

## Profile and settings

### Purpose

The profile page lets the user import viewed maps and liked songs. It also lets the user set the local API URL.

### Requirements

| ID         | Requirement                                                                                                                                                          |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PROFILE-1  | The page has three sections: Import viewed maps, Import liked songs and Local API settings.                                                                          |
| PROFILE-2  | Each import accepts a JSON array of non-empty strings. The viewed maps import requires at least one map ID.                                                          |
| PROFILE-3  | The viewed maps import adds map IDs to the viewing history. It keeps the existing history and ignores duplicate IDs.                                                 |
| PROFILE-4  | The liked songs import replaces the list of song titles for the Recommended filter. An empty array clears the list.                                                  |
| PROFILE-5  | The page tells the user that the liked songs import replaces the current list.                                                                                       |
| PROFILE-6  | Only a logged-in user can send an import request. The page shows a message when the user must log in.                                                                |
| PROFILE-7  | The page shows an error for invalid input or a failed request. The page keeps the input when the request fails.                                                      |
| PROFILE-8  | The import button is disabled while its request is in progress. The page shows a success notification after the request succeeds.                                    |
| PROFILE-9  | The local API field accepts an HTTP or HTTPS base URL without a query or fragment. It also accepts an empty value. The Save settings button saves it in the browser. |
| PROFILE-10 | The Clear button removes the local API URL from the saved settings and clears the field.                                                                             |
| PROFILE-11 | The page shows a notification when the user saves or clears the local API URL.                                                                                       |
| PROFILE-12 | Each section shows instructions for its fields. On a small screen, the instructions and fields are in one column.                                                    |
| PROFILE-13 | The page uses the selected theme. The page does not scroll horizontally on a screen that is 390 px wide.                                                             |

### Verification

- Open the page in each theme at widths of 1536 px and 390 px.
- Try to import invalid JSON. Make sure that the browser sends no request and shows an error.
- Import viewed maps two times. Make sure that both requests succeed and the history has no duplicate IDs.
- Import a list of liked songs. Make sure that the Recommended filter uses the new list.
- Save a local API URL. Reload the page. Make sure that the field has the saved URL. Clear the field with the Clear button. Reload the page again.

## Web appearance

### Purpose

The `web` application shows the maps in a card list. The user can select a light theme or a dark theme.

The mockups are the visual reference:

- [Dark theme](../apps/web/specs/screens/map-browser-dark.png)
- [Light theme](../apps/web/specs/screens/map-browser-light.png)
- [Mobile](../apps/web/specs/screens/map-browser-mobile.png)
- [Map dialog](../apps/web/specs/screens/map-dialog-dark.png)
- [Map dialog on mobile](../apps/web/specs/screens/map-dialog-mobile.png)
- [Login dialog](../apps/web/specs/screens/login-dialog-dark.png)
- [Search](../apps/web/specs/screens/filter-search-dark.png)
- [Filters](../apps/web/specs/screens/filter-tags-dark.png)

### Requirements

| ID     | Requirement                                                                                                                                                                                                             |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| WEB-1  | The application has a light theme and a dark theme. All pages and dialogs use the selected theme.                                                                                                                       |
| WEB-2  | When the user did not select a theme, the application uses the theme of the operating system.                                                                                                                           |
| WEB-3  | The theme button in the header changes the theme. The browser keeps the selection after a reload.                                                                                                                       |
| WEB-4  | The toolbar above the list shows the number of matching maps and the number of viewed maps. The toolbar is transparent and the cards scroll under it.                                                                   |
| WEB-5  | A click on a map card opens the player. A click on a tag, the download button or the preview button does not open it.                                                                                                   |
| WEB-6  | The preview button on the cover plays the song preview. A second click stops it. Only one preview plays at a time.                                                                                                      |
| WEB-7  | The preview stops when the user opens the player, leaves the page or loads a list that does not contain the map.                                                                                                        |
| WEB-8  | A card shows the tags that fit on one line and the number of hidden tags. A hover, a focus or a tap on the number opens a tooltip with links to the hidden tags.                                                        |
| WEB-9  | The list shows placeholder cards while maps load. When no map matches the filter, the list shows a message.                                                                                                             |
| WEB-10 | On a screen of 600 px or less, the list has one column and the toolbar contains the sort control.                                                                                                                       |
| WEB-11 | On a screen of 600 px or less, the active filters stay on one line. The user scrolls them horizontally.                                                                                                                 |
| WEB-12 | A click on a map card opens the map dialog. The dialog has a top bar, the 3D player, a bar with the difficulties and a side panel.                                                                                      |
| WEB-13 | The dialog copies the `!bsr` request of the map. It can add the map to the playlist, download it and install it in the game.                                                                                            |
| WEB-14 | The side panel shows all the tags, the map description and the actions. Long content scrolls and the actions stay visible.                                                                                              |
| WEB-15 | On a screen of 900 px or less, the dialog fills the screen and shows the map data below the player. The user can share the BeatSaver link of the map.                                                                   |
| WEB-16 | On a phone in landscape orientation, the player fills the dialog. The rotation does not reload the player.                                                                                                              |
| WEB-17 | The dialog shows the mapper name only when the API gives it.                                                                                                                                                            |
| WEB-18 | The login dialog has two modes: log in and create an account. The password is hidden. A button shows it.                                                                                                                |
| WEB-19 | When the request fails, the login dialog shows the reason and keeps the entered values. It marks only the fields that cause the error.                                                                                  |
| WEB-20 | The user stays logged in after a reload. This applies after a login and after a registration.                                                                                                                           |
| WEB-21 | The number after `#` in the URL is the number of maps before the first visible map. After a reload, the list starts with this map. At the start of the list, the URL has no number.                                     |
| WEB-22 | A change of the filter or of the sort order starts the list again from the first map.                                                                                                                                   |
| WEB-23 | The install button opens a `beatsaver://` link. When no application opens in 2 seconds, a message tells the user to install BS Manager and to turn on its OneClick installations. The message has a link to BS Manager. |
| WEB-24 | Each notification has a button that hides it. It also closes automatically after 15 seconds.                                                                                                                            |
| WEB-25 | When the playlist button gets no answer from the `local-api` application, the error tells the user to install and start it. The error has a link to the application.                                                    |
| WEB-26 | The text search and the tag filter are separate. The search field in the header contains only the text. The toolbar contains the filter buttons and the active filters.                                                 |
| WEB-27 | When the user types in the search field, a list opens. The first item searches the text in titles and descriptions. The other items are the tags that match the text.                                                   |
| WEB-28 | In the search list, the arrow keys select an item, Enter applies it and Esc closes the list. The `/` key moves the focus to the search field.                                                                           |
| WEB-29 | The selection of a tag in the search list adds a tag filter. It does not change the active text search.                                                                                                                 |
| WEB-30 | The toolbar has the filter buttons Tags, NPS, BPM, Duration, Score, Date added and More. Each button opens a popover and shows the number of its active filters.                                                        |
| WEB-31 | In the Tags popover, the first click on a tag includes it, the second click excludes it and the third click clears it. A map must have all the included tags and none of the excluded tags.                             |
| WEB-32 | A change in a popover applies automatically 500 ms after the last change. Thus, quick changes send one list request and one count request. The popover does not show the number of matches.                             |
| WEB-33 | Each active filter has a button that removes it. The Clear all button removes all the filters. It does not remove the text search.                                                                                      |
| WEB-34 | The Viewed and Recommended filters are available only to a logged-in user.                                                                                                                                              |
| WEB-35 | On a screen of 600 px or less, the filter buttons stay on one line. The user scrolls them horizontally.                                                                                                                 |

Not in scope: these items from the mockups.

- The favorites.
- The search in artists and mappers.
- The switch between all tags and any tag.
- The button with the number of matches in the popover.

### Verification

- Select each theme. Make sure that the list, the profile page, the login dialog and the player dialog use it.
- Reload the page. Make sure that the theme does not change.
- Play the preview of one map and then of a different map. Make sure that the first preview stops.
- Click three tags quickly. Make sure that the browser sends one `GET /maps/list` request.
- Search a text that contains `&`. Reload the page. Make sure that the search does not change.
- Open the list and the player on a screen that is 390 px wide. Make sure that the page does not scroll horizontally.
