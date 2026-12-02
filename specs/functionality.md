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
| MAPS-9 | The `web` application shows the list before the total is available. The footer hides the total until it is available.                 |

### Verification

- Send `GET /maps/list`. Make sure that the response has no `total` field.
- Send `GET /maps/count` two times with the same filter. Make sure that the second response comes from the cache.
- Open the `web` application. Scroll the list. Make sure that the browser does not send a new `GET /maps/count` request.
