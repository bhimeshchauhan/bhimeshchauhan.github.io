import React from "react";
import work from "../data/Work";
import { ExperienceWrapper, WorkWrapper } from "../styles/workStyle.js";
import Layout from "../components/layout";
import Timeline from "../components/Experience/Timeline";
import { experienceSchema } from "../utils/schema";

const Experience = () => (
	<Layout seo={{ title: "Experience: 10+ Years Building AI Platforms", description: "10+ years of production software: AI platforms, distributed systems, payments, IoT, and technical leadership across startups and scale-ups.", structuredData: experienceSchema(work) }}>
		<ExperienceWrapper>
			<WorkWrapper>
				<h1>Professional Experience</h1>
				<h2>Core Engineering Competencies & AI Experience</h2>
				<Timeline jobs={work} />
			</WorkWrapper>
		</ExperienceWrapper>
	</Layout>
);

export default Experience;
