// @/targets/countdown-widget/CountdownWidget.swift
// home screen (small, medium) + lock screen (circular, rectangular, inline) countdown widget
import AppIntents
import SwiftUI
import WidgetKit

// ─── timeline ────────────────────────────────────────────────────────────────

struct CountdownEntry: TimelineEntry {
    let date: Date
    let countdown: SharedCountdown?
}

struct CountdownProvider: AppIntentTimelineProvider {
    func placeholder(in context: Context) -> CountdownEntry {
        CountdownEntry(date: Date(), countdown: .sample)
    }

    func snapshot(for configuration: SelectCountdownIntent, in context: Context) async -> CountdownEntry {
        let countdown = resolve(configuration) ?? (context.isPreview ? .sample : nil)
        return CountdownEntry(date: Date(), countdown: countdown)
    }

    // widgets can't run a live clock, so ios is handed a list of moments ahead of time
    // and swaps to the next one on its own, without the app being open.
    // the app also reloads this whenever a countdown changes
    func timeline(for configuration: SelectCountdownIntent, in context: Context) async -> Timeline<CountdownEntry> {
        let countdown = resolve(configuration)
        let now = Date()

        // the medium widget shows hours and minutes, the others only show days
        let showsMinutes = context.family == .systemMedium
        var dates = showsMinutes ? minuteDates(from: now) : midnightDates(from: now)

        // switch to the finished look at the exact moment the countdown ends
        if let countdown, let last = dates.last, countdown.targetDate > now, countdown.targetDate < last {
            dates.append(countdown.targetDate)
        }

        let entries = dates.sorted().map { CountdownEntry(date: $0, countdown: countdown) }
        return Timeline(entries: entries, policy: .atEnd)
    }

    // now, then every midnight for the next month. enough for a days-left number
    private func midnightDates(from now: Date) -> [Date] {
        let calendar = Calendar.current
        var dates = [now]
        var midnight = calendar.startOfDay(for: now)

        for _ in 0..<31 {
            guard let next = calendar.date(byAdding: .day, value: 1, to: midnight) else { break }
            midnight = next
            dates.append(midnight)
        }
        return dates
    }

    // now, then the start of every minute for the next 3 hours.
    // when those run out, ios asks for a fresh timeline
    private func minuteDates(from now: Date) -> [Date] {
        let startOfMinute = Date(timeIntervalSince1970: (now.timeIntervalSince1970 / 60).rounded(.down) * 60)
        var dates = [now]

        for minute in 1...180 {
            dates.append(startOfMinute.addingTimeInterval(Double(minute) * 60))
        }
        return dates
    }

    // the countdown picked in Edit Widget — or the soonest one if none was picked (or it was deleted)
    private func resolve(_ configuration: SelectCountdownIntent) -> SharedCountdown? {
        let all = CountdownStore.all()
        if let id = configuration.countdown?.id, let picked = all.first(where: { $0.id == id }) {
            return picked
        }
        let now = Date()
        return all.first { $0.targetDate > now } ?? all.first
    }
}

// ─── widget ──────────────────────────────────────────────────────────────────

struct CountdownWidget: Widget {
    let kind = "CountdownWidget"

    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: kind, intent: SelectCountdownIntent.self, provider: CountdownProvider()) { entry in
            CountdownWidgetView(entry: entry)
        }
        .configurationDisplayName("Countdown")
        .description("See how many days are left. Long-press → Edit Widget to pick a countdown.")
        .supportedFamilies([
            .systemSmall,
            .systemMedium,
            .accessoryCircular,
            .accessoryRectangular,
            .accessoryInline,
        ])
    }
}

// ─── views ───────────────────────────────────────────────────────────────────

struct CountdownWidgetView: View {
    @Environment(\.widgetFamily) private var family
    let entry: CountdownEntry

    var body: some View {
        content
            // tapping opens the countdown page
            .widgetURL(URL(string: "habitpath://more/countdown"))
    }

    @ViewBuilder
    private var content: some View {
        if let countdown = entry.countdown {
            let days = daysLeft(until: countdown.targetDate, from: entry.date)
            let isDone = countdown.targetDate <= entry.date

            switch family {
            case .accessoryCircular:
                CircularView(countdown: countdown, days: days, isDone: isDone, now: entry.date)
                    .containerBackground(for: .widget) { Color.clear }
            case .accessoryRectangular:
                RectangularView(countdown: countdown, days: days, isDone: isDone)
                    .containerBackground(for: .widget) { Color.clear }
            case .accessoryInline:
                InlineView(countdown: countdown, days: days, isDone: isDone)
                    .containerBackground(for: .widget) { Color.clear }
            case .systemMedium:
                CardView(countdown: countdown, days: days, isDone: isDone, now: entry.date)
                    .containerBackground(for: .widget) { cardBackground(countdown, isDone: isDone) }
            default:
                SmallView(countdown: countdown, days: days, isDone: isDone)
                    .containerBackground(for: .widget) { cardBackground(countdown, isDone: isDone) }
            }
        } else {
            NoCountdownView(family: family)
                .containerBackground(for: .widget) {
                    family.isAccessory ? Color.clear : WidgetColors.defaultCard
                }
        }
    }

    private func cardColor(_ countdown: SharedCountdown) -> Color {
        countdown.color.map(Color.init(hex:)) ?? WidgetColors.defaultCard
    }

    // the card's own color, or grey with a green outline once it's finished, like the app's card
    @ViewBuilder
    private func cardBackground(_ countdown: SharedCountdown, isDone: Bool) -> some View {
        if isDone {
            ZStack {
                WidgetColors.finishedCard
                ContainerRelativeShape().strokeBorder(WidgetColors.finishedBorder, lineWidth: 2)
            }
        } else {
            cardColor(countdown)
        }
    }
}

// same look as the habits progress bar: white track, black border, % in the middle
private struct ProgressBarView: View {
    let value: Double
    let isDone: Bool
    var height: CGFloat = 18

    var body: some View {
        GeometryReader { geo in
            ZStack(alignment: .leading) {
                Capsule().fill(.white)
                // a plain rectangle so the filled part ends flat on the right, like the
                // habits bar. the capsule clip below still rounds the left end (and the
                // right end once it's full)
                Rectangle()
                    .fill(isDone ? WidgetColors.progressDone : WidgetColors.progress)
                    .frame(width: geo.size.width * value)
                Text("\(isDone ? 100 : Int(value * 100))%")
                    .font(.app(10, isDone ? .regular : .medium))
                    .foregroundStyle(.black)
                    .frame(maxWidth: .infinity)
            }
            .clipShape(Capsule())
            .overlay(Capsule().stroke(.black, lineWidth: 1))
        }
        .frame(height: height)
    }
}

// the small widget: the title and date, then just the days left as one big number,
// in the same style as the medium widget and the app's card
private struct SmallView: View {
    let countdown: SharedCountdown
    let days: Int
    let isDone: Bool

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Text(countdown.title)
                .font(.app(15, isDone ? .regular : .medium))
                .lineLimit(2)
            Text(countdown.targetDate, format: .dateTime.month(.abbreviated).day().year())
                .font(.app(10, isDone ? .regular : .medium))
                .opacity(0.7)

            Spacer(minLength: 0)

            if isDone {
                Text("Finished")
                    .font(.app(15, .regular))
                    .opacity(0.7)
            } else if days == 0 {
                Text("Today")
                    .font(.app(36))
                    .minimumScaleFactor(0.6)
                    .lineLimit(1)
            } else {
                // "42 days left" on one line. if a long number leaves no room, it drops "left"
                // rather than wrapping onto a second line
                ViewThatFits(in: .horizontal) {
                    daysLine(unit: "\(daysLabel(days)) left")
                    daysLine(unit: daysLabel(days))
                }
            }
        }
        .foregroundStyle(.black)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }

    // the big number with its unit beside it, kept on one line
    private func daysLine(unit: String) -> some View {
        HStack(alignment: .firstTextBaseline, spacing: 6) {
            Text("\(days)")
                .font(.app(36))
                .lineLimit(1)
            Text(unit)
                .font(.app(15))
                .lineLimit(1)
        }
        .fixedSize()
    }
}

// the medium widget: the same layout as the app's countdown card (components/countdown/CountdownCard.tsx).
// the title and date on the left, the time left as one big number with the rest underneath,
// and the progress bar. widgets only refresh once a minute, so the line under the big number stops at minutes
private struct CardView: View {
    let countdown: SharedCountdown
    let days: Int
    let isDone: Bool
    let now: Date

    var body: some View {
        let parts = timeParts(until: countdown.targetDate, from: now)
        let timeLeft = splitTimeLeft(parts)
        // the total days only add something while the big number is in months
        let showBadge = !isDone && parts.months > 0

        VStack(alignment: .leading, spacing: 0) {
            HStack(alignment: .top, spacing: 8) {
                VStack(alignment: .leading, spacing: 2) {
                    Text(countdown.title)
                        .font(.app(16, isDone ? .regular : .medium))
                        .lineLimit(1)
                    Text(countdown.targetDate, format: dateFormat)
                        .font(.app(10, isDone ? .regular : .medium))
                        .opacity(0.7)
                }
                Spacer(minLength: 0)
                if showBadge { DaysLeftBadge(days: days) }
            }

            Spacer(minLength: 0)

            if isDone {
                Text("Finished")
                    .font(.app(15, .regular))
                    .opacity(0.7)
            } else {
                HStack(alignment: .firstTextBaseline, spacing: 6) {
                    Text("\(timeLeft.value)")
                        .font(.app(36))
                        .minimumScaleFactor(0.6)
                        .lineLimit(1)
                    Text(timeLeft.unit)
                        .font(.app(15))
                }
                if !timeLeft.rest.isEmpty {
                    Text(timeLeft.rest)
                        .font(.app(12))
                        .opacity(0.7)
                        .padding(.top, 2)
                }
            }

            // keeps a gap between the time left and the progress bar even when space is tight
            Spacer(minLength: 10)

            if countdown.showProgress {
                ProgressBarView(
                    value: progress(of: countdown, at: now),
                    isDone: isDone,
                    height: 28
                )
            }
        }
        .foregroundStyle(.black)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }

    private var dateFormat: Date.FormatStyle {
        countdown.hasTime
            ? .dateTime.month(.abbreviated).day().year().hour().minute()
            : .dateTime.month(.abbreviated).day().year()
    }
}

// total days left, in the corner: white with a black outline, and the calendar in the
// countdown page's red, like the badge on the app's card
private struct DaysLeftBadge: View {
    let days: Int

    var body: some View {
        HStack(spacing: 4) {
            Image(systemName: "calendar")
                .font(.system(size: 9))
                .foregroundStyle(WidgetColors.badgeIcon)
            Text("\(days) \(daysLabel(days))")
                .font(.app(10))
                .foregroundStyle(.black)
        }
        .padding(.horizontal, 10)
        .padding(.vertical, 3)
        .background(RoundedRectangle(cornerRadius: 12).fill(.white))
        .overlay(RoundedRectangle(cornerRadius: 12).stroke(.black, lineWidth: 1))
    }
}

// lock screen: ring fills with progress (if on), days in the middle
private struct CircularView: View {
    let countdown: SharedCountdown
    let days: Int
    let isDone: Bool
    let now: Date

    var body: some View {
        if countdown.showProgress {
            Gauge(value: isDone ? 1 : progress(of: countdown, at: now)) {
                EmptyView()
            } currentValueLabel: {
                label
            }
            .gaugeStyle(.accessoryCircularCapacity)
        } else {
            ZStack {
                AccessoryWidgetBackground()
                label
            }
        }
    }

    @ViewBuilder
    private var label: some View {
        if isDone {
            Text("🎉").font(.system(size: 20))
        } else {
            VStack(spacing: -2) {
                Text("\(days)")
                    .font(.app(20))
                    .minimumScaleFactor(0.5)
                    .widgetAccentable()
                Text(daysLabel(days))
                    .font(.app(9))
            }
        }
    }
}

private struct RectangularView: View {
    let countdown: SharedCountdown
    let days: Int
    let isDone: Bool

    var body: some View {
        VStack(alignment: .leading, spacing: 1) {
            Text(countdown.title)
                .font(.app(15))
                .lineLimit(1)
                .widgetAccentable()
            if isDone {
                Text("YOU DID IT!")
                    .font(.app(14))
            } else {
                Text("\(days) \(daysLabel(days)) left")
                    .font(.app(14))
            }
            Text(countdown.targetDate, format: .dateTime.month(.abbreviated).day().year())
                .font(.app(12))
                .opacity(0.7)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

// the single line above the clock
private struct InlineView: View {
    let countdown: SharedCountdown
    let days: Int
    let isDone: Bool

    var body: some View {
        if isDone {
            Text("\(countdown.title) is here! 🎉")
        } else {
            Label("\(countdown.title): \(days) \(daysLabel(days))", systemImage: "hourglass")
        }
    }
}

private struct NoCountdownView: View {
    let family: WidgetFamily

    var body: some View {
        switch family {
        case .accessoryInline:
            Text("No countdowns yet")
        case .accessoryCircular:
            ZStack {
                AccessoryWidgetBackground()
                Image(systemName: "hourglass").font(.system(size: 20))
            }
        case .accessoryRectangular:
            VStack(alignment: .leading) {
                Text("No countdowns yet").font(.app(15))
                Text("Add one in HabitPath").font(.app(13))
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        default:
            VStack(spacing: 6) {
                Image(systemName: "hourglass").font(.system(size: 28))
                Text("No countdowns yet")
                    .font(.app(14))
                Text("Add one in HabitPath")
                    .font(.app(12))
                    .opacity(0.7)
            }
            .multilineTextAlignment(.center)
            .foregroundStyle(.black)
        }
    }
}

private extension WidgetFamily {
    var isAccessory: Bool {
        self == .accessoryCircular || self == .accessoryRectangular || self == .accessoryInline
    }
}
