
import readline
    from "node:readline/promises";

const rl =
    readline.createInterface({

        input: process.stdin,

        output: process.stdout

    });

console.log(

`
Select a collection type:

1. Cryptocurrency

2. Real Estate

3. Jobs

`
);

const source =
    await rl.question("> ");

let query = "";

if (source === "1") {

    console.log(

`
Choose a cryptocurrency:

1. Bitcoin

2. Ethereum

`
    );

    const crypto =
        await rl.question("> ");

    query =
        crypto === "1"

            ? "https://coinmarketcap.com/currencies/bitcoin/"

            : "https://coinmarketcap.com/currencies/ethereum/";

}

else if (source === "2") {

    console.log(
        "\nPaste a HAR property URL:\n"
    );

    query =
        await rl.question("> ");

}

else if (source === "3") {

    console.log(
        "\nEnter a job search keyword:\n"
    );

    const keyword =
        await rl.question("> ");

    query =
        `https://www.indeed.com/jobs?q=${encodeURIComponent(keyword)}`;

}

console.log(`\nTarget:\n${query}\n`);

rl.close();
