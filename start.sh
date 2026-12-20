#!/bin/bash
cd ~/git/fancy_LVB_Telegram_Bot
docker rm -f fancylvbbot
git checkout master
git pull
docker build -t fancy_lvb_bot .
docker compose up -d
