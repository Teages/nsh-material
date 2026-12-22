The bar's Expressive form is the short bar: 64dp, labels always visible. The
baseline set (`variant="baseline"`) is the legacy 80dp bar, vertical items only.

`arrangement="centered"` centers the group and gives the extra width to the
ends — the medium-window layout, where the horizontal item (icon beside the
label) also belongs. Badge counts cap at four characters ("999+"), and an unread
badge is hidden and unspoken while its destination is selected.

`FloatingNavigationBar` is the floating pill: the same destination contract
(`items` + `value`, or uncontrolled through `defaultValue`), with one rounded
container and a full-content pill indicator enclosing both the icon and the
label of the selected destination. Its destinations are still one Tab stop
(arrows move focus, Home/End jump to the ends, Enter/Space select), and
`iconPosition: 'start'` puts the icon beside the label inside the pill. Items
keep their badges, disabled state and labels; `variant` and `arrangement` belong
to the standard bar only.
