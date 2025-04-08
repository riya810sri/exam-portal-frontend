import React from 'react';
import { Card, CardContent, Grid, Typography, Box } from '@mui/material';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import AssessmentIcon from '@mui/icons-material/Assessment';
import BarChartIcon from '@mui/icons-material/BarChart';

const ScoreSummary = ({ examResults }) => {
  if (!examResults || examResults.length === 0) {
    return (
      <Typography variant="body1" color="text.secondary" sx={{ mt: 2 }}>
        No exams taken yet.
      </Typography>
    );
  }

  const totalExams = examResults.length;
  const avgScore = (
    examResults.reduce((sum, exam) => sum + (exam.score || 0), 0) / totalExams
  ).toFixed(2);
  const highestScore = Math.max(...examResults.map(exam => exam.score || 0));

  const summaryData = [
    {
      title: 'Total Exams',
      value: totalExams,
      icon: <AssessmentIcon color="primary" fontSize="large" />,
    },
    {
      title: 'Average Score',
      value: `${avgScore}%`,
      icon: <BarChartIcon color="success" fontSize="large" />,
    },
    {
      title: 'Highest Score',
      value: `${highestScore}%`,
      icon: <EmojiEventsIcon color="warning" fontSize="large" />,
    },
  ];

  return (
    <Box sx={{ mt: 4 }}>
      <Grid container spacing={2}>
        {summaryData.map((item, idx) => (
          <Grid item xs={12} sm={4} key={idx}>
            <Card elevation={2}>
              <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                {item.icon}
                <Box>
                  <Typography variant="subtitle1" color="text.secondary">
                    {item.title}
                  </Typography>
                  <Typography variant="h6">{item.value}</Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
};

export default ScoreSummary;
