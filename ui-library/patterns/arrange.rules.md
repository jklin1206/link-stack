# Arrange a page

Do this before you choose a part.

1. **List the jobs**: each thing people come to do or to find out.
2. **Decide which jobs share this page.**

| The job is                                  | It goes                                                                                                   |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Needed in the same moment                   | On this page                                                                                              |
| About the same thing, but in another moment | In a tab of that thing. When its state changes what people do now, one line of it stays here and opens it |
| About another thing, or for another person  | On its own page, with a link                                                                              |

Room that is left is no reason to bring a job back. More than six groups means that you skipped this step. When the user said what goes on the page, build that, and say what you would move.

3. **Give the first job the most room.** Jobs that people do together stand side by side, such as an order and the customer they talk to.
4. **Give each job the shape of its content.**

| It holds                                | Shape                                                               |
| --------------------------------------- | ------------------------------------------------------------------- |
| What needs an answer now                | At the top, apart from the rest, each with its facts and its button |
| Many things of one kind, to compare     | A table                                                             |
| How much, and how it changes            | A few large figures, a chart                                        |
| What is true of this one thing          | Pairs of label and value, in a narrow column                        |
| What happened, or was said              | A feed with the time, and its box to write in                       |
| A few things that people choose between | Cards beside each other                                             |

5. **Show where each group begins and ends.**

| The page has                                | Separate with                                                                                     |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| One list, one text or one form              | Space, and no card                                                                                |
| Two or three groups of one kind             | A title and 32 of space, or a card for each                                                       |
| Several jobs, or different kinds of content | A card for each group, on a tinted page: `--part-page: var(--part-side)` on the frame of the page |

## Cards

- A card is `<section className="part-panel">` with 16 to 24 inside. Its title is at the top left, its action at the top right.
- Many parts are already a card, such as `Table`, `Queue` and the charts. Put none around them.
- Don't put a card in a card, around one fact, or around each row of a list. The whole list is the group.
- Make a card as large as its job matters. A grid of equal boxes says that nothing is first.

## Hierarchy

- **Many words of one weight are a fault.** Cut words. Then set the deciding value apart by size, weight or place, and by color last.
- The title, the toolbar, the table text and the cards start on the same vertical line. Text lines up left. Numbers that people compare line up right, with equal decimals.
- A control is on the page once. So is a fact, except one that is raised at the top as a thing to answer.

## One of each control bar

A page has one side menu, and each list has one line that filters. They never stack, also when they come from two parts. Beside a side menu, a record opens as its own page with its own address, never next to its list.

| You are about to add                         | Do instead                                                                     |
| -------------------------------------------- | ------------------------------------------------------------------------------ |
| A second side menu beside the first          | Tabs under the title, or open the second level inside the first menu           |
| Tabs, then chips, then a filter bar          | One line: the views at the left, one Filter button and the search at the right |
| A switch over a list that has its own filter | Keep the one people use. The other goes in the menu of the list, or away       |

A list that fits in view needs no filter.

## Room

- **Dead space is a fault**: one side is empty while a group waits further down. Move that group up, show more rows, or make the page narrower. Don't fill it with larger type or decoration.
- **Columns end together.** Within 48, stretch the shorter last card. More than that: move a small group under the short column, shorten the list that grows behind "Show older", or start a new row.

## Look from far away

Take a small screenshot. Count the groups and point at the first job.

| You see                                                       | Do                                        |
| ------------------------------------------------------------- | ----------------------------------------- |
| One long column at 1280 or wider that does not need the width | Put side by side what people use together |
| Groups that all look like the same list of rows               | Go back to 4: they hold different things  |
| Several jobs, and only titles part them                       | Go back to 5: give them surfaces          |
| Equal boxes, and none is first                                | Go back to 3: make the first job larger   |
