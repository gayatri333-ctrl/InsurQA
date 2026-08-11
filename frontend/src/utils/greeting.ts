export function getGreeting(): string {
    const hour = new Date().getHours();
    let options: string[] = [];

    if (hour >= 5 && hour < 12) {
        // Morning (5:00–11:59)
        options = [
            "Good morning",
            "Early start today",
            "Hey, Early Bird",
            "Hey, Morning Star!",
            "Rise and shine"
        ];
    } else if (hour >= 12 && hour < 17) {
        // Afternoon (12:00–16:59)
        options = [
            "Good afternoon",
            "Hope your day's going well",
            "Back at it!",
            "Hey, Afternoon Achiever!",
            "Hey, It's time to own the day"
        ];
    } else if (hour >= 17 && hour < 21) {
        // Evening (17:00–20:59)
        options = [
            "Good evening",
            "Winding down?",
            "Hey, Evening Star!",
            "Hope you had a great day",
            "Still going strong"
        ];
    } else {
        // Night (21:00–4:59)
        options = [
            "Working late?",
            "Quiet hours, Serious work!",
            "Hey, Let's end the Day Strong",
            "Burning the midnight oil",
            "Good night"
        ];
    }

    return options[Math.floor(Math.random() * options.length)];
}
