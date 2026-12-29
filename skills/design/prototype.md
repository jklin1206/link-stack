# Versions of one element

For one element, such as a toast, a pricing card or a hold-to-delete button. Whole screens go through step 4 of [SKILL.md](SKILL.md). When the request names a whole screen, take the one piece that matters most, say which and why, and offer the rest.

1. **Say the brief in one sentence**: what it is, where it lives, what it must do. Look at what stands around it: the background, the neighbors, the sizes.
2. **Choose 4 directions**, or the number the user named. `show_versions` takes 4 at most, so show more in two rounds. Give each a name that describes it ("Quiet", "Dense", never "Option A") and one axis: layout, density, personality, motion or interaction. Two that differ only in color or words are one.
3. **Build each one so that it could ship.** Each meets `DESIGN.md`, uses the variables of the product and takes its motion from [motion.md](../polish/motion.md). Real actions, names and numbers. No dead buttons.
4. **Keep them out of the production code**, in one folder. Each stands alone, full size, in its real surroundings: a toast has a page behind it, a button has its form.
5. **Do step 5 of SKILL.md** on each, and press everything yourself.
6. **Show them, then stop.** The choice is the user's. Per version: when it wins, and what it costs. Recommend one, with a reason from the product and how often people use it.

| Where | Show with |
| --- | --- |
| In an app | Each version at its own address, with `show_versions` |
| No app | One HTML file with the switcher in [picker.md](picker.md), copied exactly. Changing the version has no motion |

7. **After the pick**, build it into its real place in the way of that project, and delete the others with their folder. For another round, vary around the one the user liked.

Done when the picked version runs in its place and nothing imports from the folder.
