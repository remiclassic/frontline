# Fleet review

The [original lineup](before/fleet.jpg) comes from `aad64fb`. Compare the [first fitting pass](pass1/fleet.jpg) and [revised lineup](after/fleet.jpg) under the same studio lighting. The script builds the actual VehicleView for each variant with its normal construction data and shared materials. The presentation camera fits each vehicle’s bounds. The resulting WebPs also supply the in-game fleet cards.

| Family | Changes |
| --- | --- |
| Rover | Vaulted shade roof, upholstered seat backs, raised hood and wheel arches |
| APC | Rolled wheel guards and vented rear deck |
| Truck | Tensioned canvas straps, brow over the cab and stronger hood profile |
| ATV | Faceted nose, high arches and more lean in a turn |
| Medical | Separate ivory roof crowns over the cab and aid compartment |
| Tracked | Recessed hub covers and separate upper and lower tread motion |
| Rotorcraft | Divided windows and a brass band across the forward canopy |
| Launch | Tapered hull, new cabin crown, deck rail posts and life ring centres |
| Sidecar | Curved saddle and guards over the front and passenger wheels |
| Amphibious | Short roof, wheel guards and gentle pitch and roll while afloat |
| Recovery | Bonnet, cab crown, running boards and six-wheel arches |
| Biplane | Shaped canopy and colored wingtip caps |
| Train | Vaulted carriage roof, wheel linkage and straighter rail stance |
| Airship | Shaped wooden gondola, ribs and slow lateral rocking |

[Original seat view](before/seat.jpg) and [new seat view](after/seat.jpg) show the truck driving in the Green Valley review scene. In seat mode the left dial shows speed relative to the vehicle maximum. The right dial shows the proportion of remaining hull condition. The panel stays camera-relative. It does not model individual enclosed interiors. Vehicle controls, handling and collision remain unchanged.

To repeat with Chrome and Playwright Core, serve the archived tree on port 5193 and the working tree on 5173.

```sh
node tools/fleet10b.mjs before --ride
node tools/fleet10b.mjs after --ride
```

This is automated visual inspection. Steering feel, combinations of passengers and cargo, towing transitions, and long sessions in every family still need human review.
