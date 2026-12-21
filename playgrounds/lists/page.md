# Lists

A list is a continuous vertical index of rows. The container groups them on the container surface
with the corner-large shape; a row's height follows its content: one line is 56dp, two lines 72dp,
and three lines 88dp.

A row that takes a press is a button. In a list that declares `selectionMode`, a pressable row is
a radio (`single`) or a checkbox (`multiple`) instead, with one Tab stop for the whole list and
the arrow keys moving between rows; a row without a press is not selectable.

The segmented variant splits the rows with 2dp gaps. A folder-like group on a segmented row is the
expand group: the header row toggles the children rows' reveal.

Expressive rows round positionally: 16dp on the outer corners, 4dp on the inner ones, and 16dp all
around when selected. `dragged` is a caller-driven visual state on every variant; expressive rows
take the ReorderListTokens tertiary-container fill, 16dp shape and level-4 elevation, while the
baseline set keeps the hub's dragged rows.

A row swipes away when the swipe passes the 56dp threshold; the caller removes the row it reports.
The background slot behind it is the caller's, and the row keeps scrolling vertically while the
gesture claims only a horizontally dominant move.
